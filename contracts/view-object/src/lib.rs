//! Freeimg view object contract: sharded view receipts for `fimgur.view.v1`.
//!
//! Params: `["fimgur.view.v1", postId, epoch, shard, segment]`.
//! State: a sorted record log `{version:1, kind:"view", records:[...]}` where
//! each receipt is signed by an anonymous viewer key and merged LWW by
//! `viewId`, so retries and replays never double-count.
mod canonical;
mod validate;

use freenet_stdlib::prelude::*;
use serde_json::Value;
use sha2::{Digest, Sha256};
use validate::{merge_record_logs_for, parse_and_validate_state, parse_params, Params};

type ResultOf<T> = Result<T, ContractError>;

fn invalid() -> ContractError {
    ContractError::InvalidUpdate
}

fn sha256(bytes: &[u8]) -> [u8; 32] {
    let mut h = Sha256::new();
    h.update(bytes);
    h.finalize().into()
}

fn params_from(raw: &[u8]) -> ResultOf<Params> {
    parse_params(raw).map_err(|_| invalid())
}

struct ViewObject;

#[contract]
impl ContractInterface for ViewObject {
    fn validate_state(
        params: Parameters<'static>,
        state: State<'static>,
        _related: RelatedContracts<'static>,
    ) -> ResultOf<ValidateResult> {
        let p = match parse_params(params.as_ref()) {
            Ok(p) => p,
            Err(_) => return Ok(ValidateResult::Invalid),
        };
        let bytes = state.as_ref();
        if bytes.is_empty() {
            return Ok(ValidateResult::Valid);
        }
        match parse_and_validate_state(&p, bytes) {
            Ok(_) => Ok(ValidateResult::Valid),
            Err(_) => Ok(ValidateResult::Invalid),
        }
    }

    fn update_state(
        params: Parameters<'static>,
        state: State<'static>,
        data: Vec<UpdateData<'static>>,
    ) -> ResultOf<UpdateModification<'static>> {
        let p = params_from(params.as_ref())?;
        let current = state.as_ref();
        let mut parsed: Vec<Value> = Vec::new();
        if !current.is_empty() {
            parsed.push(
                parse_and_validate_state(&p, current).map_err(|_| ContractError::InvalidState)?,
            );
        }
        let mut apply = |raw: &[u8]| -> ResultOf<()> {
            if raw.is_empty() {
                return Ok(());
            }
            parsed.push(parse_and_validate_state(&p, raw).map_err(|_| invalid())?);
            Ok(())
        };
        for d in &data {
            match d {
                UpdateData::State(v) => apply(v.as_ref())?,
                UpdateData::Delta(v) => apply(v.as_ref())?,
                UpdateData::StateAndDelta { state, delta } => {
                    apply(state.as_ref())?;
                    apply(delta.as_ref())?;
                }
                _ => return Err(invalid()),
            }
        }
        if parsed.is_empty() {
            return Err(invalid());
        }
        let merged = merge_record_logs_for(&p, &parsed).map_err(|_| invalid())?;
        Ok(UpdateModification::valid(State::from(merged)))
    }

    fn summarize_state(
        params: Parameters<'static>,
        state: State<'static>,
    ) -> ResultOf<StateSummary<'static>> {
        let p = params_from(params.as_ref())?;
        if state.as_ref().is_empty() {
            return Ok(StateSummary::from(sha256(&[]).to_vec()));
        }
        parse_and_validate_state(&p, state.as_ref()).map_err(|_| ContractError::InvalidState)?;
        Ok(StateSummary::from(sha256(state.as_ref()).to_vec()))
    }

    fn get_state_delta(
        params: Parameters<'static>,
        state: State<'static>,
        summary: StateSummary<'static>,
    ) -> ResultOf<StateDelta<'static>> {
        let p = params_from(params.as_ref())?;
        if !state.as_ref().is_empty() {
            parse_and_validate_state(&p, state.as_ref())
                .map_err(|_| ContractError::InvalidState)?;
        }
        if summary.as_ref() == sha256(state.as_ref()) {
            return Ok(StateDelta::from(Vec::new()));
        }
        Ok(StateDelta::from(state.as_ref().to_vec()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use canonical::{canonical, parse_canonical};
    use ed25519_dalek::{Signer, SigningKey};
    use serde_json::{json, Value};
    use validate::{is_pubkey, is_shard, view_shard, DOM_VIEW, SIG_PREFIX};

    fn signing_key(seed: u8) -> SigningKey {
        let mut bytes = [0u8; 32];
        for (i, b) in bytes.iter_mut().enumerate() {
            *b = seed.wrapping_mul(31).wrapping_add(i as u8);
        }
        SigningKey::from_bytes(&bytes)
    }
    fn hex(bytes: &[u8]) -> String {
        let mut s = String::new();
        for b in bytes {
            s.push_str(&format!("{:02x}", b));
        }
        s
    }
    fn sign_record(mut record: Value, k: &SigningKey) -> Value {
        let payload = canonical(&record).unwrap();
        let mut msg = Vec::new();
        msg.extend_from_slice(SIG_PREFIX);
        msg.extend_from_slice(DOM_VIEW.as_bytes());
        msg.push(b'\n');
        msg.extend_from_slice(&payload);
        let sig = k.sign(&msg);
        record
            .as_object_mut()
            .unwrap()
            .insert("signature".into(), Value::String(hex(&sig.to_bytes())));
        record
    }
    fn params_for(post_id: &str, shard: &str, segment: &str) -> Parameters<'static> {
        let value = json!(["fimgur.view.v1", post_id, "0", shard, segment]);
        Parameters::from(canonical(&value).unwrap())
    }
    fn view_record(k: &SigningKey, view_id: &str, post_id: &str, segment: &str) -> Value {
        sign_record(
            json!({
                "viewId": view_id,
                "postId": post_id,
                "viewerId": hex(&k.verifying_key().to_bytes()),
                "viewedAt": 1_700_000_000_000u64,
                "epoch": "0",
                "shard": view_shard(view_id),
                "segment": segment,
                "revision": 1,
            }),
            k,
        )
    }
    fn state(records: Vec<Value>) -> State<'static> {
        State::from(canonical(&json!({"version": 1, "kind": "view", "records": records})).unwrap())
    }
    fn parse_state(bytes: &[u8]) -> Value {
        parse_canonical(bytes).unwrap()
    }

    #[test]
    fn shard_is_hex() {
        let s = view_shard("view-1");
        assert!(is_shard(&s));
        assert!(is_pubkey(&hex(&signing_key(1).verifying_key().to_bytes())));
    }

    #[test]
    fn validates_and_merges_views() {
        let key = signing_key(2);
        let rec = view_record(&key, "view-1", "post-1", "00001");
        let shard = view_shard("view-1");
        let p = params_for("post-1", &shard, "00001");
        let parsed = parse_params(p.as_ref()).unwrap();
        let st = state(vec![rec.clone()]);
        assert!(parse_and_validate_state(&parsed, st.as_ref()).is_ok());

        let merged = ViewObject::update_state(
            p.clone(),
            State::from(Vec::new()),
            vec![UpdateData::State(st)],
        )
        .unwrap()
        .unwrap_valid();
        assert_eq!(parse_state(merged.as_ref())["records"], json!([rec]));

        // Replaying the same receipt is idempotent.
        let merged2 = ViewObject::update_state(
            p.clone(),
            State::from(merged.as_ref().to_vec()),
            vec![UpdateData::State(state(vec![rec.clone()]))],
        )
        .unwrap()
        .unwrap_valid();
        assert_eq!(
            parse_state(merged2.as_ref())["records"].as_array().unwrap().len(),
            1
        );

        // Concurrent distinct viewIds union.
        let key2 = signing_key(3);
        let rec2 = view_record(&key2, "view-2", "post-1", "00001");
        let p2 = params_for("post-1", &view_shard("view-2"), "00001");
        if view_shard("view-2") == shard {
            let u = ViewObject::update_state(
                p,
                State::from(merged2.as_ref().to_vec()),
                vec![UpdateData::State(state(vec![rec2.clone()]))],
            )
            .unwrap()
            .unwrap_valid();
            assert_eq!(parse_state(u.as_ref())["records"].as_array().unwrap().len(), 2);
        }
        let _ = p2;
    }

    #[test]
    fn rejects_wrong_shard_and_bad_signature() {
        let key = signing_key(4);
        let rec = view_record(&key, "view-9", "post-1", "00001");
        let wrong = params_for("post-1", "ff", "00001");
        let parsed = parse_params(wrong.as_ref()).unwrap();
        assert!(parse_and_validate_state(&parsed, state(vec![rec.clone()]).as_ref()).is_err());

        let mut bad = rec;
        bad.as_object_mut()
            .unwrap()
            .insert("signature".into(), Value::String("00".repeat(64)));
        let p = params_for("post-1", &view_shard("view-9"), "00001");
        let parsed = parse_params(p.as_ref()).unwrap();
        assert!(parse_and_validate_state(&parsed, state(vec![bad]).as_ref()).is_err());
    }

    #[test]
    fn rejects_scope_replay_into_other_segment() {
        let key = signing_key(5);
        let rec = view_record(&key, "view-7", "post-1", "00001");
        let other = params_for("post-1", &view_shard("view-7"), "00002");
        let parsed = parse_params(other.as_ref()).unwrap();
        assert!(parse_and_validate_state(&parsed, state(vec![rec]).as_ref()).is_err());
    }
}
