# contracts/social-object/

## Purpose

Một Freenet WASM contract dùng chung cho toàn bộ Freeimg social protocol
(identity, handle, post, journal, comment, vote, collection, social graph,
discovery, notification, private inbox, moderation, release registry). Loại
contract được chọn bằng phần tử đầu của params canonical JSON
(`"freeimg.<kind>.v1"`).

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
  - signed-doc (identity, post, collection, release, discovery): rank
    `(primary, revision, canonical bytes)`; `primary = deviceEpoch` với
    identity (root revocation thắng stale device), `0` với kind khác.
  - record-log (handle, journal, comment, vote, social, notification, private,
    moderation, public-feed): LWW theo `(revision, canonical record bytes)`
    cho từng key, giữ records sort tăng dần; vượt cap trả lỗi, không âm thầm
    bỏ record.
  - public-feed (multi-writer): params `["fimgur.public-feed.v1", day
    YYYY-MM-DD, shard 00..03]`; mỗi record do tác giả ký domain
    `fimgur.public-feed-entry.v1`, key `authorId/postId`, shard =
    `sha256(authorId)[0] % 4`, có `deleted` tombstone; scope record khớp
    day/shard params.
  - social relation `follow|block|mute` (shard hash gồm relation); notification
    key `senderId/eventId`; moderation kind `label|report|filter` (filter do
    provider ký với `action: hide|warn|blur`); release migration
    `0 < from < to <= currentVersion`.
- `src/lib.rs`: `ContractInterface` impl (`validate_state`, `update_state`,
  `summarize_state` = SHA-256 state, `get_state_delta` trả full state) + unit
  test Rust (canonical, signed post, vote, comments, identity/device grant,
  private collection shape).
- Artifact build bởi `bash tools/scripts/contract.sh` (pueue group `rust`),
  ghi ra `packages/contract-artifacts/dist/freeimg-social-object.wasm`.

## Local Contracts

- Mọi state là canonical JSON UTF-8, cap theo kind: identity 32 KiB, handle
  8 KiB, post/journal/collection/social/notification/private/moderation
  256 KiB, comment/discovery/public-feed 512 KiB, vote 1 MiB, release 64 KiB.
- Không host IO, không secret, không panic trên input không tin cậy; reject
  mọi params/state sai canonical, sai scope, sai chữ ký, trùng/không sort.
- Private collection (`visibility: "private"`) bắt buộc `name: ""`, không
  `description`, `entries: []`, có `encrypted` (`aes-256-gcm`, nonce 12 B,
  ciphertext base64url); plaintext bên trong ciphertext là mảng tuỳ ý (dùng
  được cho encrypted block/mute lists).
- Identity device proof bind `{identity, device, epoch}` với `deviceEpoch`;
  root grant/revoke bump epoch.
- Artifact hash hiện tại: `b1877167b44e0854767e510937ca705269bb3d58ef843ed6873ed3c00daaec5f`,
  khớp `SOCIAL_WASM_CODE_HASH_HEX` trong `packages/protocol/src/params.ts` và
  `packages/contract-artifacts/artifacts.json`. Đổi source release phải build
  lại, cập nhật hash ở cả hai nơi và `docs/freeimg-protocol/`.
- Không sửa tay artifact.
- View receipt (`fimgur.view.v1`) nằm ở contract riêng `contracts/view-object` (WASM hash riêng) để giữ nguyên hash social; không thêm kind `view` vào WASM này.

## Work Guidance

- Build/test Rust qua pueue: `pueue add --group rust -- cargo test --offline -p fimgur-social-object`.
- Build wasm: `pueue add --group rust -- bash tools/scripts/contract.sh`
  (build cả media-object; media artifact hash phải giữ nguyên).
- Dọn `target/` sau khi xong (`rm -rf target` qua pueue khi lớn).

## Verification

- `cargo test --offline -p fimgur-social-object` (8 test).
- `node --test tests/protocol/protocol.test.ts` (kiểm hash artifact + SDK).
- `node tests/protocol/peer-smoke.ts` (peer Freenet cô lập, PUT/GET/UPDATE
  thật cho identity/post/comment/vote).

## Child DOX Index

Không có child doc.
