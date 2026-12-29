use super::*;
use std::collections::HashMap;

#[derive(Default)]
struct Mem(HashMap<Vec<u8>, Vec<u8>>);
impl Secrets for Mem {
    fn get(&self, key: &[u8]) -> Option<Vec<u8>> {
        self.0.get(key).cloned()
    }
    fn set(&mut self, key: &[u8], value: &[u8]) -> bool {
        self.0.insert(key.to_vec(), value.to_vec());
        true
    }
    fn remove(&mut self, key: &[u8]) -> bool {
        self.0.remove(key).is_some()
    }
}

const VAULT: &str = "AQIDBA_-abcdefGHIJKLMNOPQRSTUVWXYZ0123456789";
fn s(v: Vec<u8>) -> String {
    String::from_utf8(v).unwrap()
}
fn set(v: &str) -> Vec<u8> {
    format!("{{\"op\":\"set\",\"vault\":\"{v}\"}}").into_bytes()
}

#[test]
fn set_get_clear_roundtrip() {
    let mut m = Mem::default();
    let app = Some(&[1u8; 32][..]);
    assert_eq!(
        s(handle(&mut m, app, br#"{"op":"get"}"#)),
        r#"{"ok":true,"vault":null}"#
    );
    assert_eq!(s(handle(&mut m, app, &set(VAULT))), r#"{"ok":true}"#);
    assert_eq!(
        s(handle(&mut m, app, br#"{"op":"get"}"#)),
        format!("{{\"ok\":true,\"vault\":\"{VAULT}\"}}")
    );
    assert_eq!(
        s(handle(&mut m, app, br#"{"op":"clear"}"#)),
        r#"{"ok":true}"#
    );
    assert_eq!(
        s(handle(&mut m, app, br#"{"op":"clear"}"#)),
        r#"{"ok":true}"#
    );
    assert_eq!(
        s(handle(&mut m, app, br#"{"op":"get"}"#)),
        r#"{"ok":true,"vault":null}"#
    );
}

#[test]
fn slots_are_per_app() {
    let mut m = Mem::default();
    handle(&mut m, Some(&[1u8; 32][..]), &set(VAULT));
    assert_eq!(
        s(handle(&mut m, Some(&[2u8; 32][..]), br#"{"op":"get"}"#)),
        r#"{"ok":true,"vault":null}"#
    );
    handle(&mut m, Some(&[2u8; 32][..]), br#"{"op":"clear"}"#);
    assert_eq!(
        s(handle(&mut m, Some(&[1u8; 32][..]), br#"{"op":"get"}"#)),
        format!("{{\"ok\":true,\"vault\":\"{VAULT}\"}}")
    );
}

#[test]
fn rejects_missing_origin_without_touching_secrets() {
    let mut m = Mem::default();
    assert_eq!(
        s(handle(&mut m, None, &set(VAULT))),
        r#"{"ok":false,"error":"origin"}"#
    );
    assert_eq!(
        s(handle(&mut m, None, br#"{"op":"get"}"#)),
        r#"{"ok":false,"error":"origin"}"#
    );
    assert!(m.0.is_empty());
}

#[test]
fn rejects_bad_requests() {
    let mut m = Mem::default();
    let app = Some(&[1u8; 32][..]);
    for raw in [
        &b""[..],
        b"not json",
        br#"{"op":"nope"}"#,
        br#"{"op":"get","extra":1}"#,
        br#"{"op":1}"#,
        br#"{"op":"set","vault":1}"#,
        br#"{"vault":"x"}"#,
        &[0xff, 0xfe][..],
    ] {
        assert_eq!(
            s(handle(&mut m, app, raw)),
            r#"{"ok":false,"error":"request"}"#
        );
    }
    for raw in [
        &br#"{"op":"get","vault":"x"}"#[..],
        br#"{"op":"set"}"#,
        br#"{"op":"set","vault":null}"#,
        br#"{"op":"clear","vault":"x"}"#,
    ] {
        assert_eq!(
            s(handle(&mut m, app, raw)),
            r#"{"ok":false,"error":"request"}"#
        );
    }
    assert!(m.0.is_empty());
}

#[test]
fn rejects_bad_vault_strings() {
    let mut m = Mem::default();
    let app = Some(&[1u8; 32][..]);
    let too_long = "a".repeat(MAX_VAULT + 1);
    for v in ["", too_long.as_str(), "abc+def", "abc/def", "abc=", "abc def"] {
        assert_eq!(
            s(handle(&mut m, app, &set(v))),
            r#"{"ok":false,"error":"vault"}"#
        );
    }
    let max = "a".repeat(MAX_VAULT);
    assert_eq!(s(handle(&mut m, app, &set(&max))), r#"{"ok":true}"#);
    assert_eq!(
        s(handle(&mut m, app, br#"{"op":"get"}"#)),
        format!("{{\"ok\":true,\"vault\":\"{max}\"}}")
    );
}

#[test]
fn rejects_oversized_request() {
    let mut m = Mem::default();
    let app = Some(&[1u8; 32][..]);
    let raw = vec![b' '; MAX_REQUEST + 1];
    assert_eq!(
        s(handle(&mut m, app, &raw)),
        r#"{"ok":false,"error":"size"}"#
    );
    assert_eq!(
        s(handle(&mut m, None, &raw)),
        r#"{"ok":false,"error":"origin"}"#
    );
    assert!(m.0.is_empty());
}

#[test]
fn corrupt_stored_value_reads_as_null() {
    let mut m = Mem::default();
    let app = &[1u8; 32][..];
    for bad in [&b""[..], b"bad!", &[0xff, 0xfe][..]] {
        m.0.insert(secret_key(app), bad.to_vec());
        assert_eq!(
            s(handle(&mut m, Some(app), br#"{"op":"get"}"#)),
            r#"{"ok":true,"vault":null}"#
        );
    }
}

#[test]
fn store_failure_is_reported() {
    struct Failing;
    impl Secrets for Failing {
        fn get(&self, _: &[u8]) -> Option<Vec<u8>> {
            None
        }
        fn set(&mut self, _: &[u8], _: &[u8]) -> bool {
            false
        }
        fn remove(&mut self, _: &[u8]) -> bool {
            false
        }
    }
    let mut m = Failing;
    assert_eq!(
        s(handle(&mut m, Some(&[1u8; 32][..]), &set(VAULT))),
        r#"{"ok":false,"error":"store"}"#
    );
}
