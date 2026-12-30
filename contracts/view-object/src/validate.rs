//! Parameters, schema, signature validation and merge for the Freeimg view contract.
use crate::canonical::{canonical, parse_canonical, without_signature};
use ed25519_dalek::{Signature, VerifyingKey};
use serde_json::{Map, Value};
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;

pub type R<T> = Result<T, ()>;

pub const MAX_STATE_VIEW: usize = 512 * 1024;
pub const SIG_PREFIX: &[u8] = b"fimgur.sig.v1\n";
pub const DOM_VIEW: &str = "fimgur.view.v1";

#[derive(Clone, Debug)]
pub struct Params {
    pub args: Vec<String>,
}

impl Params {
    pub fn arg(&self, i: usize) -> R<&str> {
        self.args.get(i).map(|s| s.as_str()).ok_or(())
    }
}

pub fn parse_params(raw: &[u8]) -> R<Params> {
    if raw.is_empty() || raw.len() > 1024 {
        return Err(());
    }
    let value = parse_canonical(raw)?;
    let arr = value.as_array().ok_or(())?;
    if arr.len() != 5 || arr[0].as_str() != Some("fimgur.view.v1") {
        return Err(());
    }
    let mut parts = Vec::with_capacity(arr.len());
    for item in arr {
        parts.push(item.as_str().ok_or(())?.to_string());
    }
    let args: Vec<String> = parts[1..].to_vec();
    let ok = is_token(&args[0], 1, 160)
        && is_digits(&args[1], 1, 12)
        && is_shard(&args[2])
        && is_segment(&args[3]);
    if !ok {
        return Err(());
    }
    Ok(Params { args })
}

pub fn is_hex(s: &str, len: usize) -> bool {
    s.len() == len && s.bytes().all(|b| matches!(b, b'0'..=b'9' | b'a'..=b'f'))
}
pub fn is_pubkey(s: &str) -> bool {
    is_hex(s, 64)
}
pub fn is_sig(s: &str) -> bool {
    is_hex(s, 128)
}
pub fn is_token(s: &str, min: usize, max: usize) -> bool {
    (min..=max).contains(&s.len())
        && s.bytes().all(|b| {
            matches!(b, b'a'..=b'z' | b'A'..=b'Z' | b'0'..=b'9' | b'_' | b'-' | b'.' | b':')
        })
}
pub fn is_shard(s: &str) -> bool {
    is_hex(s, 2)
}
pub fn is_digits(s: &str, min: usize, max: usize) -> bool {
    (min..=max).contains(&s.len()) && s.bytes().all(|b| b.is_ascii_digit())
}
pub fn is_segment(s: &str) -> bool {
    if s.is_empty() || s.len() > 48 {
        return false;
    }
    let parts: Vec<&str> = s.split('/').collect();
    if parts.is_empty() || parts.len() > 2 {
        return false;
    }
    for part in parts {
        if part.is_empty() || part.len() > 24 || part == "." || part == ".." {
            return false;
        }
        if !part
            .bytes()
            .all(|b| matches!(b, b'a'..=b'z' | b'A'..=b'Z' | b'0'..=b'9' | b'_' | b'-' | b'.'))
        {
            return false;
        }
    }
    true
}

pub fn sha256(bytes: &[u8]) -> [u8; 32] {
    let mut h = Sha256::new();
    h.update(bytes);
    h.finalize().into()
}

/// 16 view shards (00..0f): sha256(viewId)[0] % 16.
pub fn view_shard(view_id: &str) -> String {
    format!("{:02x}", sha256(view_id.as_bytes())[0] % 16)
}

fn decode_hex(s: &str, out_len: usize) -> R<Vec<u8>> {
    if s.len() != out_len * 2 {
        return Err(());
    }
    let bytes = s.as_bytes();
    let mut out = Vec::with_capacity(out_len);
    for pair in bytes.chunks(2) {
        let hi = hex_val(pair[0])?;
        let lo = hex_val(pair[1])?;
        out.push((hi << 4) | lo);
    }
    Ok(out)
}
fn hex_val(b: u8) -> R<u8> {
    match b {
        b'0'..=b'9' => Ok(b - b'0'),
        b'a'..=b'f' => Ok(b - b'a' + 10),
        _ => Err(()),
    }
}

pub fn verify_signature(
    pubkey_hex: &str,
    domain: &str,
    value_without_sig: &Value,
    sig_hex: &str,
) -> R<()> {
    if !is_pubkey(pubkey_hex) || !is_sig(sig_hex) {
        return Err(());
    }
    let pk: [u8; 32] = decode_hex(pubkey_hex, 32)?.try_into().map_err(|_| ())?;
    let sig_bytes: [u8; 64] = decode_hex(sig_hex, 64)?.try_into().map_err(|_| ())?;
    let vk = VerifyingKey::from_bytes(&pk).map_err(|_| ())?;
    let sig = Signature::from_bytes(&sig_bytes);
    let mut msg = Vec::with_capacity(64 + domain.len() + 512);
    msg.extend_from_slice(SIG_PREFIX);
    msg.extend_from_slice(domain.as_bytes());
    msg.push(b'\n');
    msg.extend_from_slice(&canonical(value_without_sig)?);
    vk.verify_strict(&msg, &sig).map_err(|_| ())
}

fn as_obj(v: &Value) -> R<&Map<String, Value>> {
    v.as_object().ok_or(())
}
fn keys_allowed(o: &Map<String, Value>, required: &[&str], optional: &[&str]) -> R<()> {
    for k in o.keys() {
        if !required.contains(&k.as_str()) && !optional.contains(&k.as_str()) {
            return Err(());
        }
    }
    for k in required {
        if !o.contains_key(*k) {
            return Err(());
        }
    }
    Ok(())
}
fn field<'a>(o: &'a Map<String, Value>, k: &str) -> R<&'a Value> {
    o.get(k).ok_or(())
}
fn str_field<'a>(o: &'a Map<String, Value>, k: &str) -> R<&'a str> {
    field(o, k)?.as_str().ok_or(())
}
fn uint_field(o: &Map<String, Value>, k: &str) -> R<u64> {
    let n = field(o, k)?.as_u64().ok_or(())?;
    if n > 9_007_199_254_740_991 {
        return Err(());
    }
    Ok(n)
}

pub struct ValidatedRecord {
    pub key: String,
    pub revision: u64,
    pub value: Value,
}

fn validate_view_record(p: &Params, r: &Value) -> R<ValidatedRecord> {
    let o = as_obj(r)?;
    keys_allowed(
        o,
        &[
            "viewId",
            "postId",
            "viewerId",
            "viewedAt",
            "epoch",
            "shard",
            "segment",
            "revision",
            "signature",
        ],
        &[],
    )?;
    if str_field(o, "postId")? != p.arg(0)?
        || str_field(o, "epoch")? != p.arg(1)?
        || str_field(o, "shard")? != p.arg(2)?
        || str_field(o, "segment")? != p.arg(3)?
    {
        return Err(());
    }
    let view_id = str_field(o, "viewId")?;
    if !is_token(view_id, 1, 64) {
        return Err(());
    }
    let viewer = str_field(o, "viewerId")?;
    if !is_pubkey(viewer) {
        return Err(());
    }
    let _viewed_at = uint_field(o, "viewedAt")?;
    let revision = uint_field(o, "revision")?;
    if revision == 0 {
        return Err(());
    }
    if view_shard(view_id) != p.arg(2)? {
        return Err(());
    }
    let sig = str_field(o, "signature")?;
    if !is_sig(sig) {
        return Err(());
    }
    let payload = without_signature(r)?;
    verify_signature(viewer, DOM_VIEW, &payload, sig)?;
    Ok(ValidatedRecord {
        key: view_id.to_string(),
        revision,
        value: r.clone(),
    })
}

pub fn validate_record_log(p: &Params, state: &Value) -> R<Vec<ValidatedRecord>> {
    let o = as_obj(state)?;
    keys_allowed(o, &["version", "kind", "records"], &[])?;
    if uint_field(o, "version")? != 1 || str_field(o, "kind")? != "view" {
        return Err(());
    }
    let records = field(o, "records")?.as_array().ok_or(())?;
    let mut out = Vec::with_capacity(records.len());
    let mut last_key: Option<String> = None;
    for r in records {
        let validated = validate_view_record(p, r)?;
        if let Some(prev) = &last_key {
            if prev >= &validated.key {
                return Err(());
            }
        }
        last_key = Some(validated.key.clone());
        out.push(validated);
    }
    Ok(out)
}

pub fn parse_and_validate_state(p: &Params, bytes: &[u8]) -> R<Value> {
    if bytes.is_empty() || bytes.len() > MAX_STATE_VIEW {
        return Err(());
    }
    let value = parse_canonical(bytes)?;
    validate_record_log(p, &value)?;
    Ok(value)
}

/// Merge states for concrete params: per-key LWW by (revision, canonical bytes).
pub fn merge_record_logs_for(p: &Params, states: &[Value]) -> R<Vec<u8>> {
    let mut merged: BTreeMap<String, (u64, Vec<u8>, Value)> = BTreeMap::new();
    for state in states {
        for rec in validate_record_log(p, state)? {
            let bytes = canonical(&rec.value)?;
            match merged.get(&rec.key) {
                Some((rev, existing, _)) if *rev > rec.revision => {}
                Some((rev, existing, _)) if *rev == rec.revision && *existing >= bytes => {}
                _ => {
                    merged.insert(rec.key, (rec.revision, bytes, rec.value));
                }
            }
        }
    }
    let records: Vec<Value> = merged.into_values().map(|(_, _, v)| v).collect();
    let mut obj = Map::new();
    obj.insert("version".into(), Value::from(1));
    obj.insert("kind".into(), Value::String("view".to_string()));
    obj.insert("records".into(), Value::Array(records));
    let bytes = canonical(&Value::Object(obj))?;
    if bytes.len() > MAX_STATE_VIEW {
        return Err(());
    }
    Ok(bytes)
}
