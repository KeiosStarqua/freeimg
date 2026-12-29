//! Fimgur social object contract (one WASM, dispatched by canonical JSON params).
//!
//! Contract kinds are selected by the first parameter, e.g.
//! `["fimgur.post.v1", "<author pubkey hex>", "<postId>"]` or
//! `["fimgur.vote.v1", "<targetId>", "<shard>"]`.
//!
//! Two merge families share the same binary:
//! - signed documents (identity, post, collection, release, discovery):
//!   state grows by signed revision; the highest revision (tie broken by
//!   canonical state bytes) wins deterministically.
//! - record logs (handle, journal, comment, vote, social, notification,
//!   private, moderation): state is a sorted set of individually signed
//!   records; merge is per-key LWW by (revision, canonical bytes).
mod canonical;
mod validate;

use freenet_stdlib::prelude::*;
use serde_json::Value;
use sha2::{Digest, Sha256};
use validate::{merge_record_logs, merge_signed_docs, parse_and_validate_state, parse_params, Params};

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

fn merge_update(p: &Params, current: &[u8], candidates: &[Vec<u8>]) -> ResultOf<Vec<u8>> {
    let mut states: Vec<Vec<u8>> = Vec::new();
    let mut parsed: Vec<Value> = Vec::new();
    if !current.is_empty() {
        let v = parse_and_validate_state(p, current).map_err(|_| ContractError::InvalidState)?;
        parsed.push(v.clone());
        states.push(current.to_vec());
    }
    for c in candidates {
        let v = parse_and_validate_state(p, c).map_err(|_| invalid())?;
        parsed.push(v.clone());
        states.push(c.clone());
    }
    if p.is_record_log() {
        merge_record_logs(p, &parsed).map_err(|_| invalid())
    } else {
        // Signed-doc merge: validate every candidate again, pick best.
        let best = merge_signed_docs(p, &states).map_err(|_| invalid())?;
        best.ok_or_else(invalid)
    }
}

struct SocialObject;

#[contract]
impl ContractInterface for SocialObject {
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
        if !current.is_empty() {
            parse_and_validate_state(&p, current).map_err(|_| ContractError::InvalidState)?;
        }
        let mut candidates: Vec<Vec<u8>> = Vec::new();
        let mut apply = |raw: &[u8]| -> ResultOf<()> {
            if raw.is_empty() {
                return Ok(());
            }
            candidates.push(raw.to_vec());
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
        if candidates.is_empty() {
            if current.is_empty() {
                return Err(invalid());
            }
            return Ok(UpdateModification::valid(State::from(current.to_vec())));
        }
        let merged = merge_update(&p, current, &candidates)?;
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
        let digest = sha256(state.as_ref());
        if summary.as_ref() == digest {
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
    use validate::{
        is_pubkey, is_shard, shard_for, DOM_COMMENT, DOM_VOTE,
    };

    fn signing_key(seed: u8) -> SigningKey {
        let mut bytes = [0u8; 32];
        for (i, b) in bytes.iter_mut().enumerate() {
            *b = seed.wrapping_mul(31).wrapping_add(i as u8);
        }
        SigningKey::from_bytes(&bytes)
    }
    fn pubkey_hex(k: &SigningKey) -> String {
        hex(&k.verifying_key().to_bytes())
    }
    fn hex(bytes: &[u8]) -> String {
        let mut s = String::new();
        for b in bytes {
            s.push_str(&format!("{:02x}", b));
        }
        s
    }
    fn sign_value(k: &SigningKey, domain: &str, value: &Value) -> String {
        let mut msg = Vec::new();
        msg.extend_from_slice(validate::SIG_PREFIX);
        msg.extend_from_slice(domain.as_bytes());
        msg.push(b'\n');
        msg.extend_from_slice(&canonical(value).unwrap());
        let sig = k.sign(&msg);
        hex(&sig.to_bytes())
    }
    fn params(parts: &[&str]) -> Parameters<'static> {
        let value = Value::Array(parts.iter().map(|s| Value::String(s.to_string())).collect());
        Parameters::from(canonical(&value).unwrap())
    }
    fn state_bytes(v: &Value) -> State<'static> {
        State::from(canonical(v).unwrap())
    }
    fn sign_state(mut v: Value, k: &SigningKey, domain: &str) -> Value {
        let sig = sign_value(k, domain, &v);
        v.as_object_mut()
            .unwrap()
            .insert("signature".into(), Value::String(sig));
        v
    }
    fn parse_state(bytes: &[u8]) -> Value {
        parse_canonical(bytes).unwrap()
    }

    fn sample_post() -> (SigningKey, Parameters<'static>, Value) {
        let key = signing_key(1);
        let pk = pubkey_hex(&key);
        let params = params(&["fimgur.post.v1", &pk, "post-1"]);
        let mut post = json!({
            "version": 1,
            "postId": "post-1",
            "authorId": pk,
            "title": "hello",
            "description": "body",
            "tags": ["art", "nature"],
            "items": [{
                "id": "m1",
                "reference": {"kind": "media", "v": 1, "binding": "x", "descriptor": "y"},
                "kind": "image",
                "width": 100,
                "height": 80
            }],
            "visibility": "public",
            "status": "active",
            "createdAt": 1000,
            "updatedAt": 1000,
            "revision": 1
        });
        post = sign_state(post, &key, "fimgur.post.v1");
        (key, params, post)
    }

    #[test]
    fn canonical_json_is_strict_and_matches_js_shape() {
        let v = json!({"b": 1, "a": "line\n\"x\"", "arr": [true, null, -1]});
        let bytes = canonical(&v).unwrap();
        assert_eq!(
            String::from_utf8(bytes.clone()).unwrap(),
            "{\"a\":\"line\\n\\\"x\\\"\",\"arr\":[true,null,-1],\"b\":1}"
        );
        assert!(parse_canonical(&bytes).is_ok());
        assert!(parse_canonical(b"{\"a\": 1}").is_err());
        assert!(parse_canonical(b"{\"a\":1.5}").is_err());
        assert!(parse_canonical(b"{\"a\":1}x").is_err());
    }

    #[test]
    fn signed_post_accepts_revision_and_rejects_tamper() {
        let (key, ps, post) = sample_post();
        let good = state_bytes(&post);
        let v = SocialObject::validate_state(ps.clone(), good.clone(), RelatedContracts::default()).unwrap();
        assert!(matches!(v, ValidateResult::Valid));
        // Update from empty works.
        let out = SocialObject::update_state(
            ps.clone(),
            State::from(Vec::new()),
            vec![UpdateData::State(good.clone())],
        )
        .unwrap();
        assert_eq!(out.unwrap_valid().as_ref(), canonical(&post).unwrap().as_slice());
        // Tampered title rejected.
        let mut bad = post.clone();
        bad["title"] = json!("changed");
        assert!(SocialObject::update_state(
            ps.clone(),
            State::from(Vec::new()),
            vec![UpdateData::State(state_bytes(&bad))],
        )
        .is_err());
        // Revision 2 supersedes revision 1 regardless of order.
        let mut rev2 = post.clone();
        rev2["revision"] = json!(2);
        rev2["title"] = json!("updated");
        rev2.as_object_mut().unwrap().remove("signature");
        let rev2 = sign_state(rev2, &key, "fimgur.post.v1");
        let b1 = canonical(&post).unwrap();
        let b2 = canonical(&rev2).unwrap();
        let m12 = merge_signed_docs(&parse_params(ps.as_ref()).unwrap(), &[b1.clone(), b2.clone()]).unwrap().unwrap();
        let m21 = merge_signed_docs(&parse_params(ps.as_ref()).unwrap(), &[b2.clone(), b1.clone()]).unwrap().unwrap();
        assert_eq!(m12, b2);
        assert_eq!(m21, b2);
        // Concurrent updates are commutative and idempotent.
        let mut rev3a = rev2.clone();
        rev3a["revision"] = json!(3);
        rev3a["title"] = json!("a");
        rev3a.as_object_mut().unwrap().remove("signature");
        let rev3a = sign_state(rev3a, &key, "fimgur.post.v1");
        let mut rev3b = rev2.clone();
        rev3b["revision"] = json!(3);
        rev3b["title"] = json!("b");
        rev3b.as_object_mut().unwrap().remove("signature");
        let rev3b = sign_state(rev3b, &key, "fimgur.post.v1");
        let p = parse_params(ps.as_ref()).unwrap();
        let ab = merge_signed_docs(&p, &[canonical(&rev3a).unwrap(), canonical(&rev3b).unwrap()]).unwrap();
        let ba = merge_signed_docs(&p, &[canonical(&rev3b).unwrap(), canonical(&rev3a).unwrap()]).unwrap();
        assert_eq!(ab, ba);
    }

    fn vote_params(voter: &str) -> Parameters<'static> {
        let shard = shard_for(voter);
        params(&["fimgur.vote.v1", "post-1", &shard])
    }
    fn vote_record(key: &SigningKey, revision: u64, value: i64) -> Value {
        let pk = pubkey_hex(key);
        let mut r = json!({
            "targetId": "post-1",
            "voterId": pk,
            "value": value,
            "revision": revision
        });
        r = sign_state(r, key, DOM_VOTE);
        r
    }
    fn vote_state(records: Vec<Value>) -> State<'static> {
        let v = json!({"version": 1, "kind": "vote", "records": records});
        State::from(canonical(&v).unwrap())
    }

    #[test]
    fn vote_records_validate_shard_and_lww_merge() {
        let alice = signing_key(2);
        let bob = signing_key(3);
        let alice_pk = pubkey_hex(&alice);
        let bob_pk = pubkey_hex(&bob);
        let ps = vote_params(&alice_pk);
        assert!(is_pubkey(&alice_pk) && is_shard(&shard_for(&alice_pk)));
        let v1 = vote_record(&alice, 1, 1);
        let v2 = vote_record(&alice, 2, -1);
        let b1 = vote_record(&bob, 1, 1);
        // Same bucket only accepts records whose voter shard matches params.
        let bucket_shard = shard_for(&alice_pk);
        let mut records = vec![v1.clone()];
        if shard_for(&bob_pk) == bucket_shard {
            records.push(b1.clone());
        } else {
            let other = params(&["fimgur.vote.v1", "post-1", &shard_for(&bob_pk)]);
            let state = vote_state(vec![b1.clone()]);
            assert!(SocialObject::validate_state(other, state, RelatedContracts::default())
                .map(|v| matches!(v, ValidateResult::Valid))
                .unwrap_or(false));
            let state = vote_state(vec![b1]);
            let res = SocialObject::validate_state(ps.clone(), state, RelatedContracts::default()).unwrap();
            assert!(matches!(res, ValidateResult::Invalid));
        }
        records.sort_by_key(|r| r["voterId"].as_str().unwrap().to_string());
        let s1 = vote_state(records.clone());
        let out = SocialObject::update_state(
            ps.clone(),
            State::from(Vec::new()),
            vec![UpdateData::State(s1)],
        )
        .unwrap()
        .unwrap_valid();
        // New revision supersedes old, and old update is ignored after new.
        let s2 = vote_state(vec![v2.clone()]);
        let out2 = SocialObject::update_state(
            ps.clone(),
            State::from(out.as_ref().to_vec()),
            vec![UpdateData::State(s2.clone())],
        )
        .unwrap()
        .unwrap_valid();
        let parsed = parse_state(out2.as_ref());
        let recs = parsed["records"].as_array().unwrap();
        let alice_rec = recs.iter().find(|r| r["voterId"] == alice_pk).unwrap();
        assert_eq!(alice_rec["value"], json!(-1));
        // Replaying v1 does not downgrade v2.
        let out3 = SocialObject::update_state(
            ps.clone(),
            State::from(out2.as_ref().to_vec()),
            vec![UpdateData::State(vote_state(vec![v1]))],
        )
        .unwrap()
        .unwrap_valid();
        assert_eq!(out3.as_ref(), out2.as_ref());
        // Forged vote rejected.
        let mut forged = vote_record(&alice, 3, 1);
        forged["value"] = json!(-1);
        let res = SocialObject::validate_state(
            ps,
            vote_state(vec![forged]),
            RelatedContracts::default(),
        )
        .unwrap();
        assert!(matches!(res, ValidateResult::Invalid));
    }

    #[test]
    fn comments_are_merged_and_sorted_by_composite_key() {
        let alice = signing_key(4);
        let bob = signing_key(5);
        let ps = params(&["fimgur.comment.v1", "post-1", "0", "00", "2026-12/00001"]);
        let mk = |k: &SigningKey, cid: &str, rev: u64, text: &str, deleted: bool| -> Value {
            let mut r = json!({
                "commentId": cid,
                "postId": "post-1",
                "authorId": pubkey_hex(k),
                "content": text,
                "revision": rev,
                "createdAt": 100,
                "deleted": deleted
            });
            r = sign_state(r, k, DOM_COMMENT);
            r
        };
        let a1 = mk(&alice, "c1", 1, "hi", false);
        let b1 = mk(&bob, "c1", 1, "hello", false);
        // Order by composite key authorId/commentId.
        let mut recs = vec![a1.clone(), b1.clone()];
        recs.sort_by_key(|r| format!("{}/{}", r["authorId"].as_str().unwrap(), r["commentId"].as_str().unwrap()));
        let state = State::from(canonical(&json!({"version":1,"kind":"comment","records":recs})).unwrap());
        assert!(matches!(
            SocialObject::validate_state(ps.clone(), state.clone(), RelatedContracts::default()).unwrap(),
            ValidateResult::Valid
        ));
        // Deleted comment with text is invalid.
        let bad = mk(&alice, "c2", 1, "not wiped", true);
        let state_bad = State::from(canonical(&json!({"version":1,"kind":"comment","records":[bad]})).unwrap());
        assert!(matches!(
            SocialObject::validate_state(ps.clone(), state_bad, RelatedContracts::default()).unwrap(),
            ValidateResult::Invalid
        ));
        // Invalid scope postId rejected (record signed for post-1 cannot enter another page).
        let other_ps = params(&["fimgur.comment.v1", "other", "0", "00", "2026-12/00001"]);
        assert!(parse_and_validate_state(
            &parse_params(other_ps.as_ref()).unwrap(),
            &canonical(&json!({"version":1,"kind":"comment","records":[a1]})).unwrap()
        )
        .is_err());
    }

    #[test]
    fn identity_device_grants_and_collection_private_shape() {
        let root = signing_key(6);
        let device = signing_key(7);
        let root_pk = pubkey_hex(&root);
        let device_pk = pubkey_hex(&device);
        let ps = params(&["fimgur.identity.v1", &root_pk]);
        let grant_payload = json!({"identity": root_pk, "device": device_pk});
        let proof = sign_value(&root, "fimgur.identity-device.v1", &grant_payload);
        let mut id = json!({
            "version": 1,
            "publicKey": root_pk,
            "username": "alice",
            "displayName": "Alice",
            "bio": "",
            "links": [],
            "devices": [{"key": device_pk, "proof": proof}],
            "signer": device_pk,
            "revision": 2
        });
        id = sign_state(id, &device, "fimgur.identity.v1");
        assert!(parse_and_validate_state(&parse_params(ps.as_ref()).unwrap(), &canonical(&id).unwrap()).is_ok());
        // Unauthorized signer rejected.
        let mallory = signing_key(8);
        let mut bad = id.clone();
        bad["signer"] = json!(pubkey_hex(&mallory));
        bad.as_object_mut().unwrap().remove("signature");
        let bad = sign_state(bad, &mallory, "fimgur.identity.v1");
        assert!(parse_and_validate_state(&parse_params(ps.as_ref()).unwrap(), &canonical(&bad).unwrap()).is_err());

        let owner_pk = root_pk.clone();
        let cps = params(&["fimgur.collection.v1", &owner_pk, "faves"]);
        let mut col = json!({
            "version": 1,
            "collectionId": "faves",
            "owner": owner_pk,
            "name": "",
            "visibility": "private",
            "entries": [],
            "encrypted": {"alg": "aes-256-gcm", "nonce": "AAAAAAAAAAAAAAAA", "ciphertext": "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"},
            "revision": 1
        });
        col = sign_state(col, &root, "fimgur.collection.v1");
        assert!(parse_and_validate_state(&parse_params(cps.as_ref()).unwrap(), &canonical(&col).unwrap()).is_ok());
        col["entries"] = json!([{"postId":"p1","addedAt":1,"position":"a"}]);
        col.as_object_mut().unwrap().remove("signature");
        let col = sign_state(col, &root, "fimgur.collection.v1");
        assert!(parse_and_validate_state(&parse_params(cps.as_ref()).unwrap(), &canonical(&col).unwrap()).is_err());
    }

    #[test]
    fn rejects_malformed_params_and_other_kind_state() {
        assert!(parse_params(b"not json").is_err());
        assert!(parse_params(br#"["fimgur.post.v1","bad","p"]"#).is_err());
        assert!(parse_params(br#"["fimgur.identity.v1","zzzz"]"#).is_err());
        let (_k, ps, _post) = sample_post();
        let vote_state = canonical(&json!({"version":1,"kind":"vote","records":[]})).unwrap();
        let p = parse_params(ps.as_ref()).unwrap();
        assert!(parse_and_validate_state(&p, &vote_state).is_err());
        // Empty state validates as uninitialized.
        let v = SocialObject::validate_state(ps, State::from(Vec::new()), RelatedContracts::default()).unwrap();
        assert!(matches!(v, ValidateResult::Valid));
    }
}
