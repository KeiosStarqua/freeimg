# contracts/social-object/

## Purpose

Một Freenet WASM contract dùng chung cho toàn bộ Fimgur social protocol
(identity, handle, post, journal, comment, vote, collection, social graph,
discovery, notification, private inbox, moderation, release registry). Loại
contract được chọn bằng phần tử đầu của params canonical JSON
(`"fimgur.<kind>.v1"`).

## Ownership

- `Cargo.toml`: crate `fimgur-social-object`, lib `fimgur_social_object`,
  `freenet-stdlib 0.8`, `sha2 0.10`, `serde_json 1`, `ed25519-dalek 2.2`
  (default-features off, `std` only để verify, không random/sign trong wasm).
- `src/canonical.rs`: canonical JSON (key sort theo UTF-8 byte, safe integer,
  không float, string escape khớp SDK TS); `parse_canonical` từ chối mọi input
  không ở dạng canonical.
- `src/validate.rs`: parse params (cap 1024 byte), schema từng kind, verify
  Ed25519 signature với domain separation `fimgur.sig.v1\n<domain>\n<json>`,
  caps state, merge:
  - signed-doc (identity, post, collection, release, discovery): revision cao
    thắng, cùng revision thì canonical bytes lớn hơn thắng (commutative).
  - record-log (handle, journal, comment, vote, social, notification, private,
    moderation): LWW theo `(revision, canonical record bytes)` cho từng key,
    giữ records sort tăng dần; vượt cap trả lỗi, không âm thầm bỏ record.
- `src/lib.rs`: `ContractInterface` impl (`validate_state`, `update_state`,
  `summarize_state` = SHA-256 state, `get_state_delta` trả full state) + unit
  test Rust (canonical, signed post, vote, comments, identity/device grant,
  private collection shape).
- Artifact build bởi `bash tools/scripts/contract.sh` (pueue group `rust`),
  ghi ra `packages/contract-artifacts/dist/fimgur-social-object.wasm`.

## Local Contracts

- Mọi state là canonical JSON UTF-8, cap theo kind: identity 32 KiB, handle
  8 KiB, post/journal/collection/social/notification/private/moderation
  256 KiB, comment/discovery 512 KiB, vote 1 MiB, release 64 KiB.
- Không host IO, không secret, không panic trên input không tin cậy; reject
  mọi params/state sai canonical, sai scope, sai chữ ký, trùng/không sort.
- Private collection (`visibility: "private"`) bắt buộc `name: ""`, không
  `description`, `entries: []`, có `encrypted` (`aes-256-gcm`, nonce 12 B,
  ciphertext base64url).
- Artifact hash hiện tại: `3ca99c28842f017808447e8eaee9732f50bfb6185c3b9ead07ff35d0e6f078d5`,
  khớp `SOCIAL_WASM_CODE_HASH_HEX` trong `packages/protocol/src/params.ts` và
  `packages/contract-artifacts/artifacts.json`. Đổi source release phải build
  lại, cập nhật hash ở cả hai nơi và `docs/fimgur-protocol/`.
- Không sửa tay artifact.

## Work Guidance

- Build/test Rust qua pueue: `pueue add --group rust -- cargo test --offline -p fimgur-social-object`.
- Build wasm: `pueue add --group rust -- bash tools/scripts/contract.sh`
  (build cả media-object; media artifact hash phải giữ nguyên).
- Dọn `target/` sau khi xong (`rm -rf target` qua pueue khi lớn).

## Verification

- `cargo test --offline -p fimgur-social-object` (6 test).
- `node --test tests/protocol/protocol.test.ts` (kiểm hash artifact + SDK).
- `node tests/protocol/peer-smoke.ts` (peer Freenet cô lập, PUT/GET/UPDATE
  thật cho identity/post/comment/vote).

## Child DOX Index

Không có child doc.
