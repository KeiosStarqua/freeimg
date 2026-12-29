//! FreeMedia v1 immutable object contract.
//!
//! Every instance is identified by its 42-byte canonical parameters
//! (`FMOB`, version 1, kind 1..4, state length, SHA-256 of the exact state).
//! The contract accepts one state only: a different state for the same
//! parameters is rejected, so two accepted states would imply a SHA-256
//! collision. All input is untrusted; no host IO or secret access is used.
use freenet_stdlib::prelude::*;
use sha2::{Digest, Sha256};

type ResultOf<T> = Result<T, ContractError>;

const MAGIC: [u8; 4] = *b"FMOB";
const VERSION: u8 = 1;
const PARAMS_LEN: usize = 42;
const KIND_SHARD: u8 = 1;
const KIND_MANIFEST: u8 = 2;
const KIND_THUMBNAIL: u8 = 3;
const KIND_ENVELOPE: u8 = 4;
const MAX_SHARD: usize = 1_048_576;
const MAX_MANIFEST: usize = 256 * 1024 + 16;
const MAX_THUMBNAIL: usize = 32 * 1024 + 16;
const MAX_ENVELOPE: usize = 512 * 1024;
/// Largest shard profile state: 16-byte salt + 512 KiB payload + 16-byte AEAD tag.
pub const MAX_SHARD_STATE: usize = 16 + 512 * 1024 + 16;

fn infallible() -> ContractError {
    ContractError::InvalidUpdate
}

#[derive(Clone, Debug, Eq, PartialEq)]
struct Params {
    kind: u8,
    state_len: usize,
    state_sha256: [u8; 32],
}

fn max_for(kind: u8) -> Option<usize> {
    match kind {
        KIND_SHARD => Some(MAX_SHARD),
        KIND_MANIFEST => Some(MAX_MANIFEST),
        KIND_THUMBNAIL => Some(MAX_THUMBNAIL),
        KIND_ENVELOPE => Some(MAX_ENVELOPE),
        _ => None,
    }
}

fn parse_params(raw: &[u8]) -> ResultOf<Params> {
    if raw.len() != PARAMS_LEN || raw[0..4] != MAGIC || raw[4] != VERSION {
        return Err(infallible());
    }
    let kind = raw[5];
    let max = max_for(kind).ok_or_else(infallible)?;
    if max == 0 {
        return Err(infallible());
    }
    let state_len = u32::from_be_bytes([raw[6], raw[7], raw[8], raw[9]]) as usize;
    if state_len == 0 || state_len > max {
        return Err(infallible());
    }
    let mut state_sha256 = [0u8; 32];
    state_sha256.copy_from_slice(&raw[10..42]);
    Ok(Params {
        kind,
        state_len,
        state_sha256,
    })
}

fn sha256(bytes: &[u8]) -> [u8; 32] {
    let mut h = Sha256::new();
    h.update(bytes);
    h.finalize().into()
}

fn valid_state(p: &Params, state: &[u8]) -> bool {
    state.len() == p.state_len && sha256(state) == p.state_sha256
}

/// Check a candidate update against the contract parameters without looking at
/// the previous state. Returns the bytes when valid.
fn candidate<'a>(p: &Params, raw: &'a [u8]) -> ResultOf<&'a [u8]> {
    if raw.is_empty() || !valid_state(p, raw) {
        return Err(infallible());
    }
    Ok(raw)
}

struct MediaObject;
#[contract]
impl ContractInterface for MediaObject {
    fn validate_state(
        params: Parameters<'static>,
        state: State<'static>,
        _related: RelatedContracts<'static>,
    ) -> ResultOf<ValidateResult> {
        let ok = match parse_params(params.as_ref()) {
            Ok(p) => valid_state(&p, state.as_ref()),
            Err(_) => false,
        };
        Ok(if ok {
            ValidateResult::Valid
        } else {
            ValidateResult::Invalid
        })
    }

    fn update_state(
        params: Parameters<'static>,
        state: State<'static>,
        data: Vec<UpdateData<'static>>,
    ) -> ResultOf<UpdateModification<'static>> {
        let p = parse_params(params.as_ref())?;
        let current = state.as_ref();
        if !current.is_empty() && !valid_state(&p, current) {
            return Err(ContractError::InvalidState);
        }
        let mut accepted: Option<Vec<u8>> = if current.is_empty() {
            None
        } else {
            Some(current.to_vec())
        };
        for d in &data {
            let mut apply = |raw: &[u8]| -> ResultOf<()> {
                if raw.is_empty() {
                    return Ok(());
                }
                let state = candidate(&p, raw)?;
                match &accepted {
                    Some(existing) if existing.as_slice() != state => Err(infallible()),
                    Some(_) => Ok(()),
                    None => {
                        accepted = Some(state.to_vec());
                        Ok(())
                    }
                }
            };
            match d {
                UpdateData::State(v) => apply(v.as_ref())?,
                UpdateData::Delta(v) => apply(v.as_ref())?,
                UpdateData::StateAndDelta { state, delta } => {
                    apply(state.as_ref())?;
                    apply(delta.as_ref())?;
                }
                _ => return Err(infallible()),
            }
        }
        match accepted {
            Some(state) => Ok(UpdateModification::valid(State::from(state))),
            None => Err(infallible()),
        }
    }

    fn summarize_state(
        params: Parameters<'static>,
        state: State<'static>,
    ) -> ResultOf<StateSummary<'static>> {
        let p = parse_params(params.as_ref())?;
        if !valid_state(&p, state.as_ref()) {
            return Err(ContractError::InvalidState);
        }
        Ok(StateSummary::from(p.state_sha256.to_vec()))
    }

    fn get_state_delta(
        params: Parameters<'static>,
        state: State<'static>,
        summary: StateSummary<'static>,
    ) -> ResultOf<StateDelta<'static>> {
        let p = parse_params(params.as_ref())?;
        if !valid_state(&p, state.as_ref()) {
            return Err(ContractError::InvalidState);
        }
        if summary.as_ref() == p.state_sha256 {
            return Ok(StateDelta::from(Vec::new()));
        }
        Ok(StateDelta::from(state.as_ref().to_vec()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use sha2::{Digest, Sha256};

    fn params(kind: u8, state: &[u8]) -> Vec<u8> {
        let mut out = Vec::with_capacity(PARAMS_LEN);
        out.extend_from_slice(&MAGIC);
        out.push(VERSION);
        out.push(kind);
        out.extend_from_slice(&(state.len() as u32).to_be_bytes());
        let mut h = Sha256::new();
        h.update(state);
        out.extend_from_slice(&h.finalize());
        out
    }
    fn p(raw: &[u8]) -> Parameters<'static> {
        Parameters::from(raw.to_vec())
    }
    fn s(raw: &[u8]) -> State<'static> {
        State::from(raw.to_vec())
    }

    #[test]
    fn accepts_exact_state_and_rejects_mutations() {
        let st = b"free-media shard bytes";
        let ps = params(KIND_SHARD, st);
        let v = MediaObject::validate_state(p(&ps), s(st), RelatedContracts::default()).unwrap();
        assert!(matches!(v, ValidateResult::Valid));
        for bad in [b"".as_slice(), b"free-media shard byteS", b"short"] {
            let v = MediaObject::validate_state(p(&ps), s(bad), RelatedContracts::default()).unwrap();
            assert!(matches!(v, ValidateResult::Invalid));
        }
    }

    #[test]
    fn rejects_malformed_params_and_unknown_kind() {
        let st = b"x";
        let good = params(KIND_MANIFEST, st);
        assert!(parse_params(&good).is_ok());
        assert!(parse_params(&good[..41]).is_err());
        assert!(parse_params(&[&good[..], b"z"].concat()).is_err());
        let mut bad = good.clone();
        bad[0] = b'X';
        assert!(parse_params(&bad).is_err());
        let mut bad = good.clone();
        bad[4] = 2;
        assert!(parse_params(&bad).is_err());
        let mut bad = good.clone();
        bad[5] = 0;
        assert!(parse_params(&bad).is_err());
        let mut bad = good;
        bad[5] = 9;
        assert!(parse_params(&bad).is_err());
        // zero length
        let mut zero = params(KIND_SHARD, b"");
        zero[6..10].copy_from_slice(&0u32.to_be_bytes());
        assert!(parse_params(&zero).is_err());
    }

    #[test]
    fn enforces_kind_caps_before_allocating() {
        let mut huge = params(KIND_THUMBNAIL, b"x");
        huge[6..10].copy_from_slice(&(MAX_THUMBNAIL as u32 + 1).to_be_bytes());
        assert!(parse_params(&huge).is_err());
        let mut huge = params(KIND_ENVELOPE, b"x");
        huge[6..10].copy_from_slice(&(MAX_ENVELOPE as u32 + 1).to_be_bytes());
        assert!(parse_params(&huge).is_err());
        let mut huge = params(KIND_MANIFEST, b"x");
        huge[6..10].copy_from_slice(&(MAX_MANIFEST as u32 + 1).to_be_bytes());
        assert!(parse_params(&huge).is_err());
        let mut huge = params(KIND_SHARD, b"x");
        huge[6..10].copy_from_slice(&(MAX_SHARD as u32 + 1).to_be_bytes());
        assert!(parse_params(&huge).is_err());
    }

    #[test]
    fn update_sets_once_then_is_idempotent_and_rejects_other_state() {
        let st = b"immutable bytes";
        let ps = params(KIND_SHARD, st);
        // first PUT from empty state
        let out = MediaObject::update_state(
            p(&ps),
            s(b""),
            vec![UpdateData::State(s(st))],
        )
        .unwrap();
        assert_eq!(out.unwrap_valid().as_ref(), st);
        // identical replay
        let out = MediaObject::update_state(
            p(&ps),
            s(st),
            vec![UpdateData::State(s(st))],
        )
        .unwrap();
        assert_eq!(out.unwrap_valid().as_ref(), st);
        // different bytes never accepted
        let other = b"immutable bytez";
        assert!(MediaObject::update_state(
            p(&ps),
            s(st),
            vec![UpdateData::State(s(other))],
        )
        .is_err());
        // delta carrying different bytes rejected
        assert!(MediaObject::update_state(
            p(&ps),
            s(st),
            vec![UpdateData::Delta(StateDelta::from(other.to_vec()))],
        )
        .is_err());
        // candidate violating commitment rejected even on empty state
        assert!(MediaObject::update_state(
            p(&ps),
            s(b""),
            vec![UpdateData::State(s(other))],
        )
        .is_err());
        // no data at all cannot create state
        assert!(MediaObject::update_state(p(&ps), s(b""), vec![]).is_err());
    }

    #[test]
    fn summary_and_delta_are_bounded() {
        let st = b"manifest-ish";
        let ps = params(KIND_MANIFEST, st);
        let sum = MediaObject::summarize_state(p(&ps), s(st)).unwrap();
        let delta = MediaObject::get_state_delta(p(&ps), s(st), sum.clone()).unwrap();
        assert!(delta.as_ref().is_empty());
        let delta = MediaObject::get_state_delta(p(&ps), s(st), StateSummary::from(vec![7u8; 32])).unwrap();
        assert_eq!(delta.as_ref(), st);
    }

    #[test]
    fn validates_sha256_known_vector_go() {
        // SHA-256("abc") reference vector.
        let expected = [
            0xba, 0x78, 0x16, 0xbf, 0x8f, 0x01, 0xcf, 0xea, 0x41, 0x41, 0x40, 0xde, 0x5d, 0xae,
            0x22, 0x23, 0xb0, 0x03, 0x61, 0xa3, 0x96, 0x17, 0x7a, 0x9c, 0xb4, 0x10, 0xff, 0x61,
            0xf2, 0x00, 0x15, 0xad,
        ];
        assert_eq!(sha256(b"abc"), expected);
    }
}
