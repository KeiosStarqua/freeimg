# contracts/view-object/

## Purpose

Freenet WASM contract riêng cho view receipt của Freeimg (`fimgur.view.v1`):
sharded counter lượt xem post, ghi ẩn danh nhiều người đồng thời, merge idempotent
theo `viewId`. Tách khỏi `social-object` để giữ nguyên hash social (post/vote/
comment cũ vẫn đọc được).

## Ownership

- `Cargo.toml`: crate `fimgur-view-object` (cùng dependency `social-object`).
- `src/canonical.rs`: canonical JSON (bản sao format của `social-object`, phải
  khớp byte với SDK TS).
- `src/validate.rs`: parse params `["fimgur.view.v1", postId, epoch, digits,
  shard, segment]`; record-log state `{version:1, kind:"view", records:[...]}`;
  record `{viewId, postId, viewerId, viewedAt, epoch, shard, segment, revision,
  signature}` ký domain `fimgur.view.v1` bởi `viewerId`; scope record khớp params
  (chống replay sang segment/shard khác); shard = `sha256(viewId)[0] % 16`
  (`00..0f`); merge key = `viewId`, LWW `(revision, canonical bytes)`; cap
  512 KiB; quá cap trả lỗi, không drop record.
- `src/lib.rs`: `ContractInterface` impl + unit test (schema, shard/sig sai,
  scope replay, merge idempotent/union).
- Artifact: `packages/contract-artifacts/dist/freeimg-view-object.wasm`, hash
  `f70091f7236a7e092eec73f983a2da4df5eac8c9d97b91c40f33c3872473c5ff`, khớp
  `VIEW_WASM_CODE_HASH_HEX` trong `packages/protocol/src/params.ts` và
  `packages/contract-artifacts/artifacts.json`.

## Local Contracts

- Không host IO/secret/panic; từ chối params/state sai canonical, sai scope,
  sai chữ ký, record không sort/trùng.
- View receipt là ẩn danh (khoá Ed25519 sinh cho lượt xem); contract không
  chống bot tuyệt đối, chỉ chống trùng theo `viewId` và scope.
- Không sửa artifact tay; build qua `bash tools/scripts/contract.sh` (pueue
  group `rust`). Đổi source phải build lại + cập nhật hash ở SDK,
  `artifacts.json`, `docs/freeimg-protocol/`.

## Work Guidance

- Test Rust: `pueue add --group rust -- cargo test --offline -p fimgur-view-object`.
- Build wasm: `pueue add --group rust -- bash tools/scripts/contract.sh`.
- Dọn `target/` sau khi xong.

## Verification

- `cargo test --offline -p fimgur-view-object`.
- `node --test tests/protocol/protocol.test.ts` (kiểm hash artifact + SDK view test).

## Child DOX Index

Không có child doc.
