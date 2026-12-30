# delegates/user-vault/ — User-vault delegate (Rust/WASM)

## Purpose

Delegate Freenet (`fimgur-user-vault`) giữ **encrypted identity-vault blob** (base64url ciphertext của browser) trong secret store của node, để website Freeimg (iframe sandbox không có Web Storage) tự mở lại identity mà không cần lưu vault trong URL. Build ra `packages/contract-artifacts/dist/freeimg-user-vault.wasm`.

## Ownership

- `src/lib.rs`: `handle` (logic thuần qua trait `Secrets`) và `UserVault` (`#[delegate]`, nối `DelegateCtx`).
- `src/tests.rs`: unit test không cần runtime host (map trong bộ nhớ).
- `Cargo.toml`: crate `fimgur-user-vault`; feature rỗng `freenet-main-delegate`/`trace` chỉ để macro `#[delegate]` không báo cfg lạ.

## Local Contracts

- Giao thức: `ApplicationMessage.payload` là JSON UTF-8 <= 16384 byte, `deny_unknown_fields`. `{"op":"get"}` -> `{"ok":true,"vault":"<stored>"|null}`; `{"op":"set","vault":"<1..=12000 [A-Za-z0-9_-]>"}` -> `{"ok":true}`; `{"op":"clear"}` -> `{"ok":true}`. Lỗi -> `{"ok":false,"error":"origin|size|request|vault|store"}` (không bao giờ chứa request/vault). Trả lời `processed=true`, giữ nguyên `context`. Giá trị lưu hỏng đọc ra `vault:null`.
- Secret key = `fimgur.user.vault.v1:` ‖ bytes `ContractInstanceId` của `MessageOrigin::WebApp`. Origin khác `WebApp` (None, Delegate) bị từ chối, không đụng secret; mỗi website contract chỉ thấy vault của chính nó.
- Chỉ xử lý `InboundDelegateMsg::ApplicationMessage`; message khác trả về danh sách rỗng.
- Không panic trên input không tin cậy; không log request/vault.
- **Frozen delegate key**: đổi byte nào của wasm (kể cả đổi version dependency hoặc key prefix) đổi delegate key, các vault đã lưu mất (người dùng không giải mã được nếu không còn blob gốc): coi như đóng băng. Nếu buộc phải bump, dùng key/version mới và giữ migration.

## Work Guidance

- Chạy cargo qua pueue group `rust`, dùng `~/.cargo/bin` (toolchain ghim); build artifact bằng `bash tools/scripts/contract.sh`. Các wasm `fimgur-media-object`/`fimgur-social-object` phải giữ nguyên hash; cập nhật `blake3` của delegate trong `packages/contract-artifacts/artifacts.json` khi wasm đổi.

## Verification

- `cargo test --offline -p fimgur-user-vault`, `cargo clippy --offline -p fimgur-user-vault --all-targets -- -D warnings` (pueue `rust`).
- `bash tools/scripts/contract.sh` (pueue `rust`): build + copy wasm và kiểm tra export `process`.

## Child DOX Index

Không có child doc.
