//! Parameters, schemas and signature validation for the Freeimg social contract.
use crate::canonical::{canonical, parse_canonical, without_signature};
use ed25519_dalek::{Signature, VerifyingKey};
use serde_json::{Map, Value};
use sha2::{Digest, Sha256};

pub type R<T> = Result<T, ()>;

pub const MAX_STATE_IDENTITY: usize = 32 * 1024;
pub const MAX_STATE_HANDLE: usize = 8 * 1024;
pub const MAX_STATE_POST: usize = 256 * 1024;
pub const MAX_STATE_JOURNAL: usize = 256 * 1024;
pub const MAX_STATE_COMMENT: usize = 512 * 1024;
pub const MAX_STATE_VOTE: usize = 1024 * 1024;
pub const MAX_STATE_COLLECTION: usize = 256 * 1024;
pub const MAX_STATE_SOCIAL: usize = 256 * 1024;
pub const MAX_STATE_DISCOVERY: usize = 512 * 1024;
pub const MAX_STATE_PUBLIC_FEED: usize = 512 * 1024;
pub const MAX_STATE_NOTIFICATION: usize = 256 * 1024;
pub const MAX_STATE_PRIVATE: usize = 256 * 1024;
pub const MAX_STATE_MODERATION: usize = 256 * 1024;
pub const MAX_STATE_RELEASE: usize = 64 * 1024;

pub const SIG_PREFIX: &[u8] = b"fimgur.sig.v1\n";
pub const DOM_IDENTITY_DEVICE: &str = "fimgur.identity-device.v1";
pub const DOM_HANDLE_CLAIM: &str = "fimgur.handle-claim.v1";
pub const DOM_JOURNAL_ENTRY: &str = "fimgur.journal-entry.v1";
pub const DOM_COMMENT: &str = "fimgur.comment.v1";
pub const DOM_VOTE: &str = "fimgur.vote.v1";
pub const DOM_SOCIAL_EDGE: &str = "fimgur.social-edge.v1";
pub const DOM_NOTIFICATION: &str = "fimgur.notification.v1";
pub const DOM_PRIVATE_MESSAGE: &str = "fimgur.private-message.v1";
pub const DOM_MODERATION_RECORD: &str = "fimgur.moderation-record.v1";
pub const DOM_PUBLIC_FEED_ENTRY: &str = "fimgur.public-feed-entry.v1";

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Kind {
    Identity,
    Handle,
    Post,
    Collection,
    Release,
    Discovery,
    Journal,
    Comment,
    Vote,
    Social,
    Notification,
    Private,
    Moderation,
    PublicFeed,
}

#[derive(Clone, Debug)]
pub struct Params {
    pub kind: Kind,
    pub args: Vec<String>,
}

impl Params {
    pub fn arg(&self, i: usize) -> R<&str> {
        self.args.get(i).map(|s| s.as_str()).ok_or(())
    }
    pub fn state_kind(&self) -> &'static str {
        match self.kind {
            Kind::Identity => "identity",
            Kind::Handle => "handle",
            Kind::Post => "post",
            Kind::Collection => "collection",
            Kind::Release => "release",
            Kind::Discovery => "discovery",
            Kind::Journal => "journal",
            Kind::Comment => "comment",
            Kind::Vote => "vote",
            Kind::Social => "social",
            Kind::Notification => "notification",
            Kind::Private => "private",
            Kind::Moderation => "moderation",
            Kind::PublicFeed => "public-feed",
        }
    }
    pub fn cap(&self) -> usize {
        match self.kind {
            Kind::Identity => MAX_STATE_IDENTITY,
            Kind::Handle => MAX_STATE_HANDLE,
            Kind::Post => MAX_STATE_POST,
            Kind::Collection => MAX_STATE_COLLECTION,
            Kind::Release => MAX_STATE_RELEASE,
            Kind::Discovery => MAX_STATE_DISCOVERY,
            Kind::PublicFeed => MAX_STATE_PUBLIC_FEED,
            Kind::Journal => MAX_STATE_JOURNAL,
            Kind::Comment => MAX_STATE_COMMENT,
            Kind::Vote => MAX_STATE_VOTE,
            Kind::Social => MAX_STATE_SOCIAL,
            Kind::Notification => MAX_STATE_NOTIFICATION,
            Kind::Private => MAX_STATE_PRIVATE,
            Kind::Moderation => MAX_STATE_MODERATION,
        }
    }
    pub fn is_record_log(&self) -> bool {
        matches!(
            self.kind,
            Kind::Handle
                | Kind::Journal
                | Kind::Comment
                | Kind::Vote
                | Kind::Social
                | Kind::Notification
                | Kind::Private
                | Kind::Moderation
                | Kind::PublicFeed
        )
    }
}

pub fn parse_params(raw: &[u8]) -> R<Params> {
    if raw.is_empty() || raw.len() > 1024 {
        return Err(());
    }
    let value = parse_canonical(raw)?;
    let arr = value.as_array().ok_or(())?;
    if arr.is_empty() {
        return Err(());
    }
    let mut parts = Vec::with_capacity(arr.len());
    for item in arr {
        parts.push(item.as_str().ok_or(())?.to_string());
    }
    let tag = parts[0].as_str();
    let expected = match tag {
        "fimgur.identity.v1" => Kind::Identity,
        "fimgur.handle.v1" => Kind::Handle,
        "fimgur.post.v1" => Kind::Post,
        "fimgur.collection.v1" => Kind::Collection,
        "fimgur.release.v1" => Kind::Release,
        "fimgur.discovery.v1" => Kind::Discovery,
        "fimgur.journal.v1" => Kind::Journal,
        "fimgur.comment.v1" => Kind::Comment,
        "fimgur.vote.v1" => Kind::Vote,
        "fimgur.social.v1" => Kind::Social,
        "fimgur.notification.v1" => Kind::Notification,
        "fimgur.private.v1" => Kind::Private,
        "fimgur.moderation.v1" => Kind::Moderation,
        "fimgur.public-feed.v1" => Kind::PublicFeed,
        _ => return Err(()),
    };
    let args: Vec<String> = parts[1..].to_vec();
    let ok = match expected {
        Kind::Identity => args.len() == 1 && is_pubkey(&args[0]),
        Kind::Handle => args.len() == 1 && is_handle(&args[0]),
        Kind::Post => args.len() == 2 && is_pubkey(&args[0]) && is_short_id(&args[1]),
        Kind::Collection => args.len() == 2 && is_pubkey(&args[0]) && is_short_id(&args[1]),
        Kind::Release => args.len() == 2 && is_protocol_name(&args[0]) && is_pubkey(&args[1]),
        Kind::Discovery => {
            args.len() == 4
                && matches!(
                    args[0].as_str(),
                    "latest" | "trending" | "top" | "tag" | "search"
                )
                && is_pubkey(&args[1])
                && is_token(&args[2], 1, 96)
                && is_shard(&args[3])
        }
        Kind::Journal => args.len() == 2 && is_pubkey(&args[0]) && is_segment(&args[1]),
        Kind::Comment => {
            args.len() == 4
                && is_short_id(&args[0])
                && is_digits(&args[1], 1, 12)
                && is_shard(&args[2])
                && is_segment(&args[3])
        }
        Kind::Vote => args.len() == 2 && is_token(&args[0], 1, 160) && is_shard(&args[1]),
        Kind::Social => args.len() == 2 && is_pubkey(&args[0]) && is_shard(&args[1]),
        Kind::Notification => args.len() == 2 && is_pubkey(&args[0]) && is_segment(&args[1]),
        Kind::Private => args.len() == 2 && is_pubkey(&args[0]) && is_segment(&args[1]),
        Kind::Moderation => args.len() == 1 && is_pubkey(&args[0]),
        Kind::PublicFeed => args.len() == 2 && is_feed_day(&args[0]) && is_feed_shard(&args[1]),
    };
    if !ok {
        return Err(());
    }
    Ok(Params {
        kind: expected,
        args,
    })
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
pub fn is_handle(s: &str) -> bool {
    (3..=32).contains(&s.len())
        && s.bytes()
            .all(|b| matches!(b, b'a'..=b'z' | b'0'..=b'9' | b'_'))
}
pub fn is_short_id(s: &str) -> bool {
    is_token(s, 1, 64)
}
pub fn is_token(s: &str, min: usize, max: usize) -> bool {
    (min..=max).contains(&s.len())
        && s.bytes().all(|b| {
            matches!(b, b'a'..=b'z' | b'A'..=b'Z' | b'0'..=b'9' | b'_' | b'-' | b'.' | b':')
        })
}
pub fn is_tag(s: &str) -> bool {
    (1..=32).contains(&s.len())
        && s.bytes()
            .all(|b| matches!(b, b'a'..=b'z' | b'0'..=b'9' | b'_' | b'-'))
}
pub fn is_shard(s: &str) -> bool {
    is_hex(s, 2)
}
pub fn is_feed_day(s: &str) -> bool {
    let b = s.as_bytes();
    if b.len() != 10 || b[4] != b'-' || b[7] != b'-' {
        return false;
    }
    if !b.iter().enumerate().all(|(i, c)| {
        matches!(i, 4 | 7) || c.is_ascii_digit()
    }) {
        return false;
    }
    let year = s[0..4].parse::<u32>().ok();
    let month = s[5..7].parse::<u32>().ok();
    let day = s[8..10].parse::<u32>().ok();
    matches!((year, month, day), (Some(y), Some(m), Some(d)) if y >= 1970 && (1..=12).contains(&m) && (1..=31).contains(&d))
}
pub fn is_feed_shard(s: &str) -> bool {
    matches!(s, "00" | "01" | "02" | "03")
}
pub fn feed_shard(author_id: &str) -> String {
    format!("{:02x}", sha256(author_id.as_bytes())[0] % 4)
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
pub fn is_protocol_name(s: &str) -> bool {
    (1..=64).contains(&s.len())
        && s.bytes()
            .all(|b| matches!(b, b'a'..=b'z' | b'0'..=b'9' | b'.' | b'-' | b'_'))
}
fn is_b64u(s: &str, min: usize, max: usize) -> bool {
    (min..=max).contains(&s.len())
        && s.bytes()
            .all(|b| matches!(b, b'a'..=b'z' | b'A'..=b'Z' | b'0'..=b'9' | b'_' | b'-'))
}
fn b64u_len(s: &str) -> Option<usize> {
    if !is_b64u(s, 0, usize::MAX) || s.len() % 4 == 1 {
        return None;
    }
    Some(s.len() * 3 / 4)
}

pub fn sha256(bytes: &[u8]) -> [u8; 32] {
    let mut h = Sha256::new();
    h.update(bytes);
    h.finalize().into()
}
pub fn shard_for(material: &str) -> String {
    let hash = sha256(material.as_bytes());
    format!("{:02x}", hash[0])
}

pub fn decode_hex(s: &str, out_len: usize) -> R<Vec<u8>> {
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

pub fn verify_state_sig(pubkey_hex: &str, domain: &str, state: &Value) -> R<()> {
    let obj = state.as_object().ok_or(())?;
    let sig = obj.get("signature").and_then(Value::as_str).ok_or(())?;
    if !is_sig(sig) {
        return Err(());
    }
    let payload = without_signature(state)?;
    verify_signature(pubkey_hex, domain, &payload, sig)
}

// ---- value helpers ----

pub fn as_obj(v: &Value) -> R<&Map<String, Value>> {
    v.as_object().ok_or(())
}
pub fn keys_allowed(o: &Map<String, Value>, required: &[&str], optional: &[&str]) -> R<()> {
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
pub fn field<'a>(o: &'a Map<String, Value>, k: &str) -> R<&'a Value> {
    o.get(k).ok_or(())
}
pub fn str_field<'a>(o: &'a Map<String, Value>, k: &str) -> R<&'a str> {
    field(o, k)?.as_str().ok_or(())
}
pub fn bool_field(o: &Map<String, Value>, k: &str) -> R<bool> {
    field(o, k)?.as_bool().ok_or(())
}
pub fn uint_field(o: &Map<String, Value>, k: &str) -> R<u64> {
    let n = field(o, k)?.as_u64().ok_or(())?;
    if n > 9_007_199_254_740_991 {
        return Err(());
    }
    Ok(n)
}
pub fn int_field(o: &Map<String, Value>, k: &str) -> R<i64> {
    let n = field(o, k)?.as_i64().ok_or(())?;
    if !(-9_007_199_254_740_991..=9_007_199_254_740_991).contains(&n) {
        return Err(());
    }
    Ok(n)
}
pub fn opt_str<'a>(o: &'a Map<String, Value>, k: &str) -> R<Option<&'a str>> {
    match o.get(k) {
        None => Ok(None),
        Some(v) => v.as_str().map(Some).ok_or(()),
    }
}
pub fn str_array(o: &Map<String, Value>, k: &str, max_len: usize) -> R<Vec<String>> {
    let arr = field(o, k)?.as_array().ok_or(())?;
    if arr.len() > max_len {
        return Err(());
    }
    let mut out = Vec::with_capacity(arr.len());
    for item in arr {
        out.push(item.as_str().ok_or(())?.to_string());
    }
    Ok(out)
}
pub fn check_len(s: &str, max: usize) -> R<()> {
    if s.len() > max {
        return Err(());
    }
    Ok(())
}
pub fn check_object_budget(o: &Map<String, Value>, k: &str, max_bytes: usize) -> R<()> {
    let v = field(o, k)?;
    if !v.is_object() {
        return Err(());
    }
    if canonical(v)?.len() > max_bytes {
        return Err(());
    }
    Ok(())
}
pub fn check_sorted_unique(keys: &[String]) -> R<()> {
    for pair in keys.windows(2) {
        if pair[0] >= pair[1] {
            return Err(());
        }
    }
    Ok(())
}

// ---- signed documents ----

pub fn validate_identity(p: &Params, state: &Value) -> R<u64> {
    let o = as_obj(state)?;
    keys_allowed(
        o,
        &[
            "version",
            "publicKey",
            "username",
            "displayName",
            "bio",
            "links",
            "devices",
            "deviceEpoch",
            "signer",
            "revision",
            "signature",
        ],
        &["avatar", "banner"],
    )?;
    if uint_field(o, "version")? != 1 {
        return Err(());
    }
    let root = p.arg(0)?;
    if str_field(o, "publicKey")? != root {
        return Err(());
    }
    let username = str_field(o, "username")?;
    if !(1..=32).contains(&username.len())
        || !username
            .bytes()
            .all(|b| matches!(b, b'a'..=b'z' | b'0'..=b'9' | b'_' | b'.' | b'-'))
    {
        return Err(());
    }
    check_len(str_field(o, "displayName")?, 64)?;
    check_len(str_field(o, "bio")?, 1024)?;
    let links = str_array(o, "links", 16)?;
    for link in &links {
        if link.is_empty() || link.len() > 256 {
            return Err(());
        }
    }
    if o.contains_key("avatar") {
        check_object_budget(o, "avatar", 4096)?;
    }
    if o.contains_key("banner") {
        check_object_budget(o, "banner", 4096)?;
    }
    let device_epoch = uint_field(o, "deviceEpoch")?;
    let devices = field(o, "devices")?.as_array().ok_or(())?;
    if devices.len() > 16 {
        return Err(());
    }
    let mut device_keys = Vec::new();
    for d in devices {
        let d = as_obj(d)?;
        keys_allowed(d, &["key", "proof"], &[])?;
        let key = str_field(d, "key")?;
        if !is_pubkey(key) {
            return Err(());
        }
        let proof = str_field(d, "proof")?;
        if !is_sig(proof) {
            return Err(());
        }
        let mut payload = Map::new();
        payload.insert("identity".into(), Value::String(root.to_string()));
        payload.insert("device".into(), Value::String(key.to_string()));
        payload.insert("epoch".into(), Value::from(device_epoch));
        verify_signature(
            root,
            DOM_IDENTITY_DEVICE,
            &Value::Object(payload),
            proof,
        )?;
        device_keys.push(key.to_string());
    }
    check_sorted_unique(&device_keys)?;
    let signer = str_field(o, "signer")?;
    if !is_pubkey(signer) {
        return Err(());
    }
    if signer != root && !device_keys.iter().any(|k| k == signer) {
        return Err(());
    }
    let revision = uint_field(o, "revision")?;
    if revision == 0 {
        return Err(());
    }
    verify_state_sig(signer, "fimgur.identity.v1", state)?;
    Ok(revision)
}

pub fn validate_post(p: &Params, state: &Value) -> R<u64> {
    let o = as_obj(state)?;
    keys_allowed(
        o,
        &[
            "version",
            "postId",
            "authorId",
            "title",
            "description",
            "tags",
            "items",
            "visibility",
            "status",
            "createdAt",
            "updatedAt",
            "revision",
            "signature",
        ],
        &["contentWarning"],
    )?;
    if uint_field(o, "version")? != 1 {
        return Err(());
    }
    let author = p.arg(0)?;
    if str_field(o, "authorId")? != author || str_field(o, "postId")? != p.arg(1)? {
        return Err(());
    }
    check_len(str_field(o, "title")?, 256)?;
    check_len(str_field(o, "description")?, 8192)?;
    let tags = str_array(o, "tags", 16)?;
    for tag in &tags {
        if !is_tag(tag) {
            return Err(());
        }
    }
    check_sorted_unique(&tags)?;
    if let Some(cw) = opt_str(o, "contentWarning")? {
        check_len(cw, 256)?;
    }
    if let Some(v) = o.get("contentWarning") {
        if !v.is_string() {
            return Err(());
        }
    }
    let items = field(o, "items")?.as_array().ok_or(())?;
    if items.len() > 64 {
        return Err(());
    }
    let mut item_ids = Vec::new();
    for item in items {
        let it = as_obj(item)?;
        keys_allowed(
            it,
            &["id", "reference", "kind", "width", "height"],
            &["caption", "altText"],
        )?;
        let id = str_field(it, "id")?;
        if !is_short_id(id) {
            return Err(());
        }
        item_ids.push(id.to_string());
        check_object_budget(it, "reference", 4096)?;
        if !matches!(str_field(it, "kind")?, "image" | "gif" | "video") {
            return Err(());
        }
        let w = uint_field(it, "width")?;
        let h = uint_field(it, "height")?;
        if w == 0 || h == 0 || w > 16384 || h > 16384 || w.saturating_mul(h) > 40_000_000 {
            return Err(());
        }
        if let Some(c) = opt_str(it, "caption")? {
            check_len(c, 1024)?;
        }
        if let Some(a) = opt_str(it, "altText")? {
            check_len(a, 1024)?;
        }
        if (it.contains_key("caption") && !it["caption"].is_string())
            || (it.contains_key("altText") && !it["altText"].is_string())
        {
            return Err(());
        }
    }
    let mut sorted_ids = item_ids.clone();
    sorted_ids.sort();
    sorted_ids.dedup();
    if sorted_ids.len() != item_ids.len() {
        return Err(());
    }
    if !matches!(str_field(o, "visibility")?, "public" | "unlisted") {
        return Err(());
    }
    if !matches!(str_field(o, "status")?, "active" | "deleted") {
        return Err(());
    }
    let created = uint_field(o, "createdAt")?;
    let updated = uint_field(o, "updatedAt")?;
    if updated < created {
        return Err(());
    }
    let revision = uint_field(o, "revision")?;
    if revision == 0 {
        return Err(());
    }
    verify_state_sig(author, "fimgur.post.v1", state)?;
    Ok(revision)
}

fn check_b64u_field(o: &Map<String, Value>, k: &str, min: usize, max: usize) -> R<()> {
    let s = str_field(o, k)?;
    if !is_b64u(s, min, max) || s.len() % 4 == 1 {
        return Err(());
    }
    Ok(())
}

pub fn validate_collection(p: &Params, state: &Value) -> R<u64> {
    let o = as_obj(state)?;
    keys_allowed(
        o,
        &[
            "version",
            "collectionId",
            "owner",
            "name",
            "visibility",
            "entries",
            "revision",
            "signature",
        ],
        &["description", "encrypted"],
    )?;
    if uint_field(o, "version")? != 1 {
        return Err(());
    }
    let owner = p.arg(0)?;
    if str_field(o, "owner")? != owner || str_field(o, "collectionId")? != p.arg(1)? {
        return Err(());
    }
    check_len(str_field(o, "name")?, 128)?;
    if let Some(d) = opt_str(o, "description")? {
        check_len(d, 1024)?;
    }
    if o.contains_key("description") && !o["description"].is_string() {
        return Err(());
    }
    let visibility = str_field(o, "visibility")?;
    if !matches!(visibility, "public" | "unlisted" | "private") {
        return Err(());
    }
    let entries = field(o, "entries")?.as_array().ok_or(())?;
    if entries.len() > 512 {
        return Err(());
    }
    let mut prev: Option<(String, String)> = None;
    let mut seen = Vec::new();
    for e in entries {
        let eo = as_obj(e)?;
        keys_allowed(eo, &["postId", "addedAt", "position"], &[])?;
        let post_id = str_field(eo, "postId")?;
        if !is_token(post_id, 1, 160) {
            return Err(());
        }
        let _added = uint_field(eo, "addedAt")?;
        let position = str_field(eo, "position")?;
        if !is_token(position, 1, 64) {
            return Err(());
        }
        let current = (position.to_string(), post_id.to_string());
        if let Some(prev) = &prev {
            if *prev >= current {
                return Err(());
            }
        }
        prev = Some(current);
        seen.push(post_id.to_string());
    }
    if visibility == "private" {
        if !entries.is_empty() || !str_field(o, "name")?.is_empty() || o.contains_key("description") {
            return Err(());
        }
        let enc = field(o, "encrypted")?.as_object().ok_or(())?;
        keys_allowed(enc, &["alg", "nonce", "ciphertext"], &[])?;
        if str_field(enc, "alg")? != "aes-256-gcm" {
            return Err(());
        }
        check_b64u_field(enc, "nonce", 16, 16)?;
        let ct = str_field(enc, "ciphertext")?;
        if !is_b64u(ct, 24, 200_000) || ct.len() % 4 == 1 {
            return Err(());
        }
        match b64u_len(ct) {
            Some(n) if n >= 17 => {}
            _ => return Err(()),
        }
    } else if o.contains_key("encrypted") {
        return Err(());
    }
    let revision = uint_field(o, "revision")?;
    if revision == 0 {
        return Err(());
    }
    verify_state_sig(owner, "fimgur.collection.v1", state)?;
    Ok(revision)
}

pub fn validate_release(p: &Params, state: &Value) -> R<u64> {
    let o = as_obj(state)?;
    keys_allowed(
        o,
        &[
            "version",
            "protocol",
            "authority",
            "currentVersion",
            "wasmHash",
            "migrations",
            "revision",
            "signature",
        ],
        &[],
    )?;
    if uint_field(o, "version")? != 1 {
        return Err(());
    }
    let authority = p.arg(1)?;
    if str_field(o, "protocol")? != p.arg(0)? || str_field(o, "authority")? != authority {
        return Err(());
    }
    let current = uint_field(o, "currentVersion")?;
    if current == 0 {
        return Err(());
    }
    if !is_hex(str_field(o, "wasmHash")?, 64) {
        return Err(());
    }
    let migrations = field(o, "migrations")?.as_array().ok_or(())?;
    if migrations.len() > 64 {
        return Err(());
    }
    let mut prev_from: Option<u64> = None;
    for m in migrations {
        let mo = as_obj(m)?;
        keys_allowed(mo, &["from", "to", "wasmHash"], &[])?;
        let from = uint_field(mo, "from")?;
        let to = uint_field(mo, "to")?;
        if from == 0 || to <= from || to > current || !is_hex(str_field(mo, "wasmHash")?, 64) {
            return Err(());
        }
        if let Some(prev) = prev_from {
            if from <= prev {
                return Err(());
            }
        }
        prev_from = Some(from);
    }
    let revision = uint_field(o, "revision")?;
    if revision == 0 {
        return Err(());
    }
    verify_state_sig(authority, "fimgur.release.v1", state)?;
    Ok(revision)
}

pub fn validate_discovery(p: &Params, state: &Value) -> R<u64> {
    let o = as_obj(state)?;
    keys_allowed(
        o,
        &[
            "version",
            "index",
            "publisher",
            "bucket",
            "shard",
            "entries",
            "revision",
            "signature",
        ],
        &[],
    )?;
    if uint_field(o, "version")? != 1 {
        return Err(());
    }
    let publisher = p.arg(1)?;
    if str_field(o, "index")? != p.arg(0)?
        || str_field(o, "publisher")? != publisher
        || str_field(o, "bucket")? != p.arg(2)?
        || str_field(o, "shard")? != p.arg(3)?
    {
        return Err(());
    }
    let entries = field(o, "entries")?.as_array().ok_or(())?;
    if entries.len() > 1024 {
        return Err(());
    }
    let mut keys = Vec::new();
    for e in entries {
        let eo = as_obj(e)?;
        keys_allowed(
            eo,
            &[
                "postId",
                "authorId",
                "title",
                "tags",
                "createdAt",
                "postRevision",
                "scoreEstimate",
            ],
            &["thumbnail"],
        )?;
        let post_id = str_field(eo, "postId")?;
        let author_id = str_field(eo, "authorId")?;
        if !is_short_id(post_id) || !is_pubkey(author_id) {
            return Err(());
        }
        keys.push(format!("{}/{}", author_id, post_id));
        check_len(str_field(eo, "title")?, 256)?;
        let tags = str_array(eo, "tags", 16)?;
        for tag in &tags {
            if !is_tag(tag) {
                return Err(());
            }
        }
        check_sorted_unique(&tags)?;
        if eo.contains_key("thumbnail") {
            check_object_budget(eo, "thumbnail", 4096)?;
        }
        let _created = uint_field(eo, "createdAt")?;
        if uint_field(eo, "postRevision")? == 0 {
            return Err(());
        }
        let _score = uint_field(eo, "scoreEstimate")?;
    }
    check_sorted_unique(&keys)?;
    let revision = uint_field(o, "revision")?;
    if revision == 0 {
        return Err(());
    }
    verify_state_sig(publisher, "fimgur.discovery.v1", state)?;
    Ok(revision)
}

// ---- record logs ----

pub struct ValidatedRecord {
    pub key: String,
    pub revision: u64,
    pub value: Value,
}

pub fn validate_record_log(p: &Params, state: &Value) -> R<Vec<ValidatedRecord>> {
    let o = as_obj(state)?;
    keys_allowed(o, &["version", "kind", "records"], &[])?;
    if uint_field(o, "version")? != 1 {
        return Err(());
    }
    if str_field(o, "kind")? != p.state_kind() {
        return Err(());
    }
    let records = field(o, "records")?.as_array().ok_or(())?;
    let mut out = Vec::with_capacity(records.len());
    let mut last_key: Option<String> = None;
    for r in records {
        let validated = match p.kind {
            Kind::Handle => validate_handle_record(p, r)?,
            Kind::Journal => validate_journal_record(p, r)?,
            Kind::Comment => validate_comment_record(p, r)?,
            Kind::Vote => validate_vote_record(p, r)?,
            Kind::Social => validate_social_record(p, r)?,
            Kind::Notification => validate_notification_record(p, r)?,
            Kind::Private => validate_private_record(p, r)?,
            Kind::Moderation => validate_moderation_record(p, r)?,
            Kind::PublicFeed => validate_public_feed_record(p, r)?,
            _ => return Err(()),
        };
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

fn require_record_sig(record: &Value, o: &Map<String, Value>, signer: &str, domain: &str) -> R<()> {
    let _ = record;
    let sig = str_field(o, "signature")?;
    if !is_sig(sig) {
        return Err(());
    }
    let payload = without_signature(record)?;
    verify_signature(signer, domain, &payload, sig)
}

fn validate_handle_record(p: &Params, r: &Value) -> R<ValidatedRecord> {
    let o = as_obj(r)?;
    keys_allowed(o, &["handle", "owner", "identityId", "revision", "signature"], &[])?;
    if str_field(o, "handle")? != p.arg(0)? {
        return Err(());
    }
    let owner = str_field(o, "owner")?;
    if !is_pubkey(owner) || str_field(o, "identityId")? != owner {
        return Err(());
    }
    let revision = uint_field(o, "revision")?;
    if revision == 0 {
        return Err(());
    }
    require_record_sig(r, o, owner, DOM_HANDLE_CLAIM)?;
    Ok(ValidatedRecord {
        key: owner.to_string(),
        revision,
        value: r.clone(),
    })
}

fn validate_journal_record(p: &Params, r: &Value) -> R<ValidatedRecord> {
    let o = as_obj(r)?;
    keys_allowed(
        o,
        &[
            "authorId",
            "eventId",
            "type",
            "target",
            "timestamp",
            "sequence",
            "signature",
        ],
        &[],
    )?;
    let author = p.arg(0)?;
    if str_field(o, "authorId")? != author {
        return Err(());
    }
    let event_id = str_field(o, "eventId")?;
    if !is_token(event_id, 1, 128) {
        return Err(());
    }
    if !matches!(
        str_field(o, "type")?,
        "post.created" | "post.updated" | "post.deleted" | "comment.created" | "collection.updated"
    ) {
        return Err(());
    }
    check_len(str_field(o, "target")?, 160)?;
    if str_field(o, "target")?.is_empty() {
        return Err(());
    }
    let _ts = uint_field(o, "timestamp")?;
    let sequence = uint_field(o, "sequence")?;
    if sequence == 0 {
        return Err(());
    }
    require_record_sig(r, o, author, DOM_JOURNAL_ENTRY)?;
    Ok(ValidatedRecord {
        key: event_id.to_string(),
        revision: sequence,
        value: r.clone(),
    })
}

fn validate_comment_record(p: &Params, r: &Value) -> R<ValidatedRecord> {
    let o = as_obj(r)?;
    keys_allowed(
        o,
        &[
            "commentId",
            "postId",
            "authorId",
            "content",
            "revision",
            "createdAt",
            "deleted",
            "signature",
        ],
        &["parentId", "attachment", "updatedAt"],
    )?;
    if str_field(o, "postId")? != p.arg(0)? {
        return Err(());
    }
    let author = str_field(o, "authorId")?;
    if !is_pubkey(author) {
        return Err(());
    }
    let comment_id = str_field(o, "commentId")?;
    if !is_short_id(comment_id) {
        return Err(());
    }
    let content = str_field(o, "content")?;
    check_len(content, 8192)?;
    let deleted = bool_field(o, "deleted")?;
    if deleted && !content.is_empty() {
        return Err(());
    }
    if let Some(parent) = opt_str(o, "parentId")? {
        if !is_token(parent, 1, 160) {
            return Err(());
        }
    }
    if o.contains_key("parentId") && !o["parentId"].is_string() {
        return Err(());
    }
    if o.contains_key("attachment") {
        check_object_budget(o, "attachment", 4096)?;
    }
    let revision = uint_field(o, "revision")?;
    if revision == 0 {
        return Err(());
    }
    let created = uint_field(o, "createdAt")?;
    if let Some(updated) = o.get("updatedAt") {
        let updated = updated.as_u64().ok_or(())?;
        if updated < created {
            return Err(());
        }
    }
    require_record_sig(r, o, author, DOM_COMMENT)?;
    Ok(ValidatedRecord {
        key: format!("{}/{}", author, comment_id),
        revision,
        value: r.clone(),
    })
}

fn validate_vote_record(p: &Params, r: &Value) -> R<ValidatedRecord> {
    let o = as_obj(r)?;
    keys_allowed(o, &["targetId", "voterId", "value", "revision", "signature"], &[])?;
    if str_field(o, "targetId")? != p.arg(0)? {
        return Err(());
    }
    let voter = str_field(o, "voterId")?;
    if !is_pubkey(voter) {
        return Err(());
    }
    let value = int_field(o, "value")?;
    if !matches!(value, -1 | 0 | 1) {
        return Err(());
    }
    let revision = uint_field(o, "revision")?;
    if revision == 0 {
        return Err(());
    }
    if shard_for(voter) != p.arg(1)? {
        return Err(());
    }
    require_record_sig(r, o, voter, DOM_VOTE)?;
    Ok(ValidatedRecord {
        key: voter.to_string(),
        revision,
        value: r.clone(),
    })
}

fn validate_social_record(p: &Params, r: &Value) -> R<ValidatedRecord> {
    let o = as_obj(r)?;
    keys_allowed(
        o,
        &[
            "userId",
            "relation",
            "targetType",
            "targetId",
            "active",
            "revision",
            "signature",
        ],
        &[],
    )?;
    let user = p.arg(0)?;
    if str_field(o, "userId")? != user {
        return Err(());
    }
    let relation = str_field(o, "relation")?;
    if !matches!(relation, "follow" | "block" | "mute") {
        return Err(());
    }
    let target_type = str_field(o, "targetType")?;
    let target_id = str_field(o, "targetId")?;
    match target_type {
        "user" => {
            if !is_pubkey(target_id) {
                return Err(());
            }
        }
        "tag" => {
            if !is_tag(target_id) {
                return Err(());
            }
        }
        _ => return Err(()),
    }
    let _active = bool_field(o, "active")?;
    let revision = uint_field(o, "revision")?;
    if revision == 0 {
        return Err(());
    }
    if shard_for(&format!("{}:{}:{}", relation, target_type, target_id)) != p.arg(1)? {
        return Err(());
    }
    require_record_sig(r, o, user, DOM_SOCIAL_EDGE)?;
    Ok(ValidatedRecord {
        key: format!("{}/{}/{}", relation, target_type, target_id),
        revision,
        value: r.clone(),
    })
}

fn validate_notification_record(p: &Params, r: &Value) -> R<ValidatedRecord> {
    let o = as_obj(r)?;
    keys_allowed(
        o,
        &[
            "eventId",
            "recipientId",
            "senderId",
            "type",
            "targetId",
            "createdAt",
            "revision",
            "signature",
        ],
        &[],
    )?;
    if str_field(o, "recipientId")? != p.arg(0)? {
        return Err(());
    }
    let sender = str_field(o, "senderId")?;
    if !is_pubkey(sender) {
        return Err(());
    }
    let event_id = str_field(o, "eventId")?;
    if !is_token(event_id, 1, 128) {
        return Err(());
    }
    if !matches!(
        str_field(o, "type")?,
        "comment" | "reply" | "mention" | "follow" | "message"
    ) {
        return Err(());
    }
    let target = str_field(o, "targetId")?;
    if !is_token(target, 1, 160) {
        return Err(());
    }
    let _ts = uint_field(o, "createdAt")?;
    let revision = uint_field(o, "revision")?;
    if revision == 0 {
        return Err(());
    }
    require_record_sig(r, o, sender, DOM_NOTIFICATION)?;
    Ok(ValidatedRecord {
        key: format!("{}/{}", sender, event_id),
        revision,
        value: r.clone(),
    })
}

fn validate_private_record(p: &Params, r: &Value) -> R<ValidatedRecord> {
    let o = as_obj(r)?;
    keys_allowed(
        o,
        &[
            "messageId",
            "senderId",
            "recipientId",
            "ciphertext",
            "createdAt",
            "revision",
            "signature",
        ],
        &[],
    )?;
    if str_field(o, "recipientId")? != p.arg(0)? {
        return Err(());
    }
    let sender = str_field(o, "senderId")?;
    if !is_pubkey(sender) {
        return Err(());
    }
    let message_id = str_field(o, "messageId")?;
    if !is_token(message_id, 1, 128) {
        return Err(());
    }
    let ct = str_field(o, "ciphertext")?;
    if !is_b64u(ct, 24, 100_000) || ct.len() % 4 == 1 {
        return Err(());
    }
    if b64u_len(ct).map(|n| n < 16).unwrap_or(true) {
        return Err(());
    }
    let _ts = uint_field(o, "createdAt")?;
    let revision = uint_field(o, "revision")?;
    if revision == 0 {
        return Err(());
    }
    require_record_sig(r, o, sender, DOM_PRIVATE_MESSAGE)?;
    Ok(ValidatedRecord {
        key: format!("{}/{}", sender, message_id),
        revision,
        value: r.clone(),
    })
}

fn validate_moderation_record(p: &Params, r: &Value) -> R<ValidatedRecord> {
    let o = as_obj(r)?;
    keys_allowed(
        o,
        &[
            "recordId",
            "actorId",
            "kind",
            "targetId",
            "revision",
            "createdAt",
            "signature",
        ],
        &["label", "reason", "action"],
    )?;
    let actor = str_field(o, "actorId")?;
    if !is_pubkey(actor) {
        return Err(());
    }
    let record_id = str_field(o, "recordId")?;
    if !is_token(record_id, 1, 128) {
        return Err(());
    }
    let kind = str_field(o, "kind")?;
    let target = str_field(o, "targetId")?;
    if !is_token(target, 1, 160) {
        return Err(());
    }
    match kind {
        "label" => {
            if actor != p.arg(0)? || o.contains_key("action") {
                return Err(());
            }
            let label = opt_str(o, "label")?.ok_or(())?;
            if label.is_empty() || label.len() > 32 || !is_tag(label) {
                return Err(());
            }
        }
        "report" => {
            if o.contains_key("action") {
                return Err(());
            }
            if let Some(label) = opt_str(o, "label")? {
                if label.is_empty() || label.len() > 32 || !is_tag(label) {
                    return Err(());
                }
            }
            if let Some(reason) = opt_str(o, "reason")? {
                check_len(reason, 512)?;
            }
        }
        "filter" => {
            if actor != p.arg(0)? {
                return Err(());
            }
            let action = opt_str(o, "action")?.ok_or(())?;
            if !matches!(action, "hide" | "warn" | "blur") {
                return Err(());
            }
            if let Some(label) = opt_str(o, "label")? {
                if label.is_empty() || label.len() > 32 || !is_tag(label) {
                    return Err(());
                }
            }
            if let Some(reason) = opt_str(o, "reason")? {
                check_len(reason, 512)?;
            }
        }
        _ => return Err(()),
    }
    if (o.contains_key("label") && !o["label"].is_string())
        || (o.contains_key("reason") && !o["reason"].is_string())
        || (o.contains_key("action") && !o["action"].is_string())
    {
        return Err(());
    }
    let _ts = uint_field(o, "createdAt")?;
    let revision = uint_field(o, "revision")?;
    if revision == 0 {
        return Err(());
    }
    require_record_sig(r, o, actor, DOM_MODERATION_RECORD)?;
    Ok(ValidatedRecord {
        key: format!("{}/{}", actor, record_id),
        revision,
        value: r.clone(),
    })
}

fn validate_public_feed_record(p: &Params, r: &Value) -> R<ValidatedRecord> {
    let o = as_obj(r)?;
    keys_allowed(
        o,
        &[
            "day",
            "shard",
            "postId",
            "authorId",
            "title",
            "tags",
            "createdAt",
            "postRevision",
            "deleted",
            "revision",
            "signature",
        ],
        &["thumbnail"],
    )?;
    if str_field(o, "day")? != p.arg(0)? || str_field(o, "shard")? != p.arg(1)? {
        return Err(());
    }
    let author = str_field(o, "authorId")?;
    if !is_pubkey(author) {
        return Err(());
    }
    if feed_shard(author) != p.arg(1)? {
        return Err(());
    }
    let post_id = str_field(o, "postId")?;
    if !is_short_id(post_id) {
        return Err(());
    }
    check_len(str_field(o, "title")?, 256)?;
    let tags = str_array(o, "tags", 16)?;
    for tag in &tags {
        if !is_tag(tag) {
            return Err(());
        }
    }
    check_sorted_unique(&tags)?;
    if o.contains_key("thumbnail") {
        check_object_budget(o, "thumbnail", 4096)?;
    }
    let _created = uint_field(o, "createdAt")?;
    if uint_field(o, "postRevision")? == 0 {
        return Err(());
    }
    let _deleted = bool_field(o, "deleted")?;
    let revision = uint_field(o, "revision")?;
    if revision == 0 {
        return Err(());
    }
    require_record_sig(r, o, author, DOM_PUBLIC_FEED_ENTRY)?;
    Ok(ValidatedRecord {
        key: format!("{}/{}", author, post_id),
        revision,
        value: r.clone(),
    })
}

/// Validate a full state for the given parameters and return its revision
/// (0 for record logs, which merge per record).
pub fn validate_state(p: &Params, state: &Value) -> R<u64> {
    if p.is_record_log() {
        validate_record_log(p, state)?;
        return Ok(0);
    }
    match p.kind {
        Kind::Identity => validate_identity(p, state),
        Kind::Post => validate_post(p, state),
        Kind::Collection => validate_collection(p, state),
        Kind::Release => validate_release(p, state),
        Kind::Discovery => validate_discovery(p, state),
        _ => Err(()),
    }
}

pub fn parse_and_validate_state(p: &Params, bytes: &[u8]) -> R<Value> {
    if bytes.is_empty() || bytes.len() > p.cap() {
        return Err(());
    }
    let value = parse_canonical(bytes)?;
    validate_state(p, &value)?;
    Ok(value)
}

/// Build the canonical merged record-log state.
pub fn merge_record_logs(p: &Params, states: &[Value]) -> R<Vec<u8>> {
    use std::collections::BTreeMap;
    let mut merged: BTreeMap<String, (u64, Vec<u8>, Value)> = BTreeMap::new();
    for state in states {
        let records = validate_record_log(p, state)?;
        for rec in records {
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
    obj.insert("kind".into(), Value::String(p.state_kind().to_string()));
    obj.insert("records".into(), Value::Array(records));
    let bytes = canonical(&Value::Object(obj))?;
    if bytes.len() > p.cap() {
        return Err(());
    }
    Ok(bytes)
}

/// Merge full states for a signed-document contract by
/// (primary rank, revision, canonical bytes). Identity uses deviceEpoch as the
/// primary rank so a root-signed revocation beats any stale device state.
pub fn merge_signed_docs(p: &Params, states: &[Vec<u8>]) -> R<Option<Vec<u8>>> {
    let mut best: Option<(u64, u64, Vec<u8>)> = None;
    for bytes in states {
        let value = parse_and_validate_state(p, bytes)?;
        let rev = validate_state(p, &value)?;
        let primary = if p.kind == Kind::Identity {
            value
                .as_object()
                .and_then(|o| o.get("deviceEpoch"))
                .and_then(Value::as_u64)
                .ok_or(())?
        } else {
            0
        };
        let candidate = bytes.clone();
        match &best {
            Some((best_primary, best_rev, best_bytes)) => {
                if (primary, rev, &candidate) > (*best_primary, *best_rev, best_bytes) {
                    best = Some((primary, rev, candidate));
                }
            }
            None => best = Some((primary, rev, candidate)),
        }
    }
    Ok(best.map(|(_, _, b)| b))
}
