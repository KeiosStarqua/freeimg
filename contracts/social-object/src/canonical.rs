//! Canonical JSON for Freeimg social contract states and signatures.
//!
//! The format is the strict subset the protocol uses: objects with text keys
//! sorted by UTF-8 bytes, arrays, UTF-8 strings, booleans, null and safe
//! integers (no floats). Both the Rust contract and the TypeScript SDK must
//! produce byte-identical output.
use serde_json::Value;
use std::fmt::Write as _;

pub const MAX_SAFE_INT: i64 = 9_007_199_254_740_991;

pub fn canonical(value: &Value) -> Result<Vec<u8>, ()> {
    let mut out = String::new();
    write_value(value, &mut out, 0)?;
    Ok(out.into_bytes())
}

fn write_value(value: &Value, out: &mut String, depth: usize) -> Result<(), ()> {
    if depth > 32 {
        return Err(());
    }
    match value {
        Value::Null => out.push_str("null"),
        Value::Bool(true) => out.push_str("true"),
        Value::Bool(false) => out.push_str("false"),
        Value::Number(n) => {
            if let Some(i) = n.as_i64() {
                if !(-MAX_SAFE_INT..=MAX_SAFE_INT).contains(&i) {
                    return Err(());
                }
                let _ = write!(out, "{}", i);
            } else if let Some(u) = n.as_u64() {
                if u > MAX_SAFE_INT as u64 {
                    return Err(());
                }
                let _ = write!(out, "{}", u);
            } else {
                return Err(());
            }
        }
        Value::String(s) => write_string(s, out),
        Value::Array(items) => {
            out.push('[');
            for (i, item) in items.iter().enumerate() {
                if i > 0 {
                    out.push(',');
                }
                write_value(item, out, depth + 1)?;
            }
            out.push(']');
        }
        Value::Object(map) => {
            let mut keys: Vec<&String> = map.keys().collect();
            keys.sort_by(|a, b| a.as_bytes().cmp(b.as_bytes()));
            out.push('{');
            for (i, key) in keys.into_iter().enumerate() {
                if i > 0 {
                    out.push(',');
                }
                write_string(key, out);
                out.push(':');
                write_value(&map[key], out, depth + 1)?;
            }
            out.push('}');
        }
    }
    Ok(())
}

fn write_string(s: &str, out: &mut String) {
    out.push('"');
    for c in s.chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\u{08}' => out.push_str("\\b"),
            '\u{0c}' => out.push_str("\\f"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => {
                let _ = write!(out, "\\u{:04x}", c as u32);
            }
            c => out.push(c),
        }
    }
    out.push('"');
}

/// Parse a state buffer and require that it is already canonical.
pub fn parse_canonical(bytes: &[u8]) -> Result<Value, ()> {
    let value: Value = serde_json::from_slice(bytes).map_err(|_| ())?;
    if canonical(&value)? != bytes {
        return Err(());
    }
    Ok(value)
}

/// Canonical payload without the top-level `signature` field.
pub fn without_signature(value: &Value) -> Result<Value, ()> {
    let mut map = value.as_object().ok_or(())?.clone();
    map.remove("signature").ok_or(())?;
    Ok(Value::Object(map))
}
