# tests/protocol/

## Purpose

Test cho Freeimg Social Protocol: unit test node:test cho SDK/contract mirror
(`protocol.test.ts`) và peer smoke test trên Freenet node cô lập
(`peer-smoke.ts`).

## Ownership

- `protocol.test.ts`: canonical JSON/params/hash artifact, identity + device
  grant, post + media references + tamper rejection, post PUT fast path
  không pre-read/existence GET, social write update-first/PUT fallback không
  existence GET, comment CRDT (merge, reply, tombstone, scope
  mismatch, cap 512 KiB không drop), vote shard/LWW/tally,
  journal/handle/social graph, view receipts (anonymous signer, shard/scope,
  merge idempotent theo viewId, 16 shard count), collection public/private
  encryption, notification/private inbox/moderation/release, discovery + trending,
  global public feed (multi-writer, day/shard scope, LWW tombstone, merge),
  commutative merge.
- `forward-secrecy.test.ts`: prekey bundle publish/reuse/rotation/lost-store,
  v2 private message roundtrip, OTK consume/delete, replay/AAD/tamper reject,
  SPK-only bundle, legacy v1 fallback.
- `peer-smoke.ts`: spawn peer tạm qua `tools/lab/peer.ts`, PUT/GET/UPDATE thật
  cho identity, post revision, concurrent comment merge, vote buckets và view
  contract (social + view wasm).
- `stress.ts`: multi-peer cô lập (2 peer, 3 client đồng thời), concurrent
  merge/LWW, 30 voters/28 shard, discovery gần cap, private inbox, moderation,
  collection, release; in báo cáo thời gian/state bytes; chạy tay qua
  `pnpm run test:stress`.

## Local Contracts

- Chỉ dùng dữ liệu tổng hợp; không đụng hồ sơ người dùng thật.
- Peer test phải tạo thư mục tạm và kill peer trong `finally`.
- Không hardcode hash artifact ngoài `SOCIAL_WASM_CODE_HASH_HEX` /
  `VIEW_WASM_CODE_HASH_HEX`; test đọc artifact committed và so khớp.

## Work Guidance

- `pnpm test` chạy cả suite; riêng protocol: `pnpm run test:protocol`.
- Peer test cần binary `freenet` (`FREENET`, `.bin/freenet`, `PATH`, hoặc
  fallback `../freecord/.bin/freenet`); chạy `node tests/protocol/peer-smoke.ts`.

## Verification

- `node --test tests/protocol/protocol.test.ts tests/protocol/forward-secrecy.test.ts`; `node tests/protocol/peer-smoke.ts`; `node tests/protocol/stress.ts`.

## Child DOX Index

Không có child doc.
