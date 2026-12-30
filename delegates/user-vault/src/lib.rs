//! Freeimg user-vault delegate. The website runs in an opaque iframe with no
//! Web Storage, so the encrypted identity-vault blob is kept in the node's
//! secret store instead, one slot per calling web app contract
//! (`MessageOrigin::WebApp`). All input is untrusted.
use freenet_stdlib::prelude::*;
use serde::Deserialize;

const MAX_REQUEST: usize = 16_384;
const MAX_VAULT: usize = 12_000;
const KEY_PREFIX: &[u8] = b"fimgur.user.vault.v1:";

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Request {
    op: String,
    vault: Option<String>,
}

/// Secret storage the delegate logic needs; `DelegateCtx` implements it in the
/// node, tests use an in-memory map.
trait Secrets {
    fn get(&self, key: &[u8]) -> Option<Vec<u8>>;
    fn set(&mut self, key: &[u8], value: &[u8]) -> bool;
    fn remove(&mut self, key: &[u8]) -> bool;
}

impl Secrets for DelegateCtx {
    fn get(&self, key: &[u8]) -> Option<Vec<u8>> {
        self.get_secret(key)
    }
    fn set(&mut self, key: &[u8], value: &[u8]) -> bool {
        self.set_secret(key, value)
    }
    fn remove(&mut self, key: &[u8]) -> bool {
        self.remove_secret(key)
    }
}

fn secret_key(app: &[u8]) -> Vec<u8> {
    let mut k = KEY_PREFIX.to_vec();
    k.extend_from_slice(app);
    k
}

fn valid_vault(v: &str) -> bool {
    let b = v.as_bytes();
    !b.is_empty()
        && b.len() <= MAX_VAULT
        && b.iter()
            .all(|c| c.is_ascii_alphanumeric() || *c == b'-' || *c == b'_')
}

fn err(reason: &str) -> Vec<u8> {
    format!("{{\"ok\":false,\"error\":\"{reason}\"}}").into_bytes()
}

/// Handle one request for `app` (the attested web app contract id bytes).
fn handle(store: &mut impl Secrets, app: Option<&[u8]>, raw: &[u8]) -> Vec<u8> {
    let Some(app) = app else {
        return err("origin");
    };
    if raw.len() > MAX_REQUEST {
        return err("size");
    }
    let Ok(req) = serde_json::from_slice::<Request>(raw) else {
        return err("request");
    };
    let key = secret_key(app);
    match (req.op.as_str(), req.vault) {
        ("get", None) => match store.get(&key) {
            Some(v) => match String::from_utf8(v) {
                Ok(s) if valid_vault(&s) => {
                    format!("{{\"ok\":true,\"vault\":\"{s}\"}}").into_bytes()
                }
                _ => br#"{"ok":true,"vault":null}"#.to_vec(),
            },
            None => br#"{"ok":true,"vault":null}"#.to_vec(),
        },
        ("set", Some(vault)) => {
            if !valid_vault(&vault) {
                return err("vault");
            }
            if store.set(&key, vault.as_bytes()) {
                br#"{"ok":true}"#.to_vec()
            } else {
                err("store")
            }
        }
        ("clear", None) => {
            store.remove(&key);
            br#"{"ok":true}"#.to_vec()
        }
        _ => err("request"),
    }
}

pub struct UserVault;

#[delegate]
impl DelegateInterface for UserVault {
    fn process(
        ctx: &mut DelegateCtx,
        _parameters: Parameters<'static>,
        origin: Option<MessageOrigin>,
        message: InboundDelegateMsg,
    ) -> Result<Vec<OutboundDelegateMsg>, DelegateError> {
        let InboundDelegateMsg::ApplicationMessage(msg) = message else {
            return Ok(vec![]);
        };
        let app = match &origin {
            Some(MessageOrigin::WebApp(id)) => Some(id.as_bytes()),
            _ => None,
        };
        let payload = handle(ctx, app, &msg.payload);
        let mut reply = ApplicationMessage::new(payload);
        reply.context = msg.context;
        reply.processed = true;
        Ok(vec![OutboundDelegateMsg::ApplicationMessage(reply)])
    }
}

#[cfg(test)]
mod tests;
