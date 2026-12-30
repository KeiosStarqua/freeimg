# contracts/media-object/

## Purpose

Freenet immutable object contract cho FreeMedia v1 (Rust/WASM). Mỗi instance được định danh bởi 42-byte params `FMOB | v1 | kind(1..4) | u32 BE len | sha256(state)` và chỉ chấp nhận đúng một state (trùng thì idempotent, khác thì reject).

## Ownership

- `Cargo.toml`: crate `fimgur-media-object`, lib `fimgur_media_object`, `freenet-stdlib 0.8`, `sha2 0.10`.
- `src/lib.rs`: parse params, validate_state, update_state (State/Delta/StateAndDelta), summarize_state, get_state_delta, unit test caps/immutability/SHA-256 vector.
- Artifact build bởi `bash tools/scripts/contract.sh` (qua pueue group `rust`), ghi ra `packages/contract-artifacts/dist/freeimg-media-object.wasm`.

## Local Contracts

- Cap theo kind: shard 1 MiB (profile thực tế ≤ 524,320 B), manifest 256 KiB + 16, thumbnail 32 KiB + 16, envelope 512 KiB.
- Không host IO, không secret, không panic trên input không tin cậy.
- Byte wasm quyết định code hash/object key. Artifact hiện tại có blake3 `0ec077312ec9305646932a55485299c5b26efa7c966ff2d29779eacd6d276f7b`, khớp `WASM_CODE_HASH_HEX` trong `packages/media/src/protocol.ts`. Không sửa tay artifact; đổi source phải build lại và cập nhật allowlist/docs.

## Work Guidance

- Build/test Rust qua pueue: `pueue add --group rust -- cargo test -p fimgur-media-object` (submit, `pueue wait`, đọc log).
- Dọn `target/` sau khi xong.

## Verification

- `cargo test -p fimgur-media-object` (6 test); `node --test tests/media/protocol.test.ts` kiểm hash artifact.

## Child DOX Index

Không có child doc.
