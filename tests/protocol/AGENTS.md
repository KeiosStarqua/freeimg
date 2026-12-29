# tests/protocol/

## Purpose

Test cho Fimgur Social Protocol: unit test node:test cho SDK/contract mirror
(`protocol.test.ts`) và peer smoke test trên Freenet node cô lập
(`peer-smoke.ts`).

## Ownership

- `protocol.test.ts`: canonical JSON/params/hash artifact, identity + device
  grant, post + media references + tamper rejection, comment CRDT (merge,
  reply, tombstone, scope mismatch, cap 512 KiB không drop), vote shard/LWW/
  tally, journal/handle/social graph, collection public/private encryption,
  notification/private inbox/moderation/release, discovery + trending,
  commutative merge.
- `peer-smoke.ts`: spawn peer tạm qua `tools/lab/peer.ts`, PUT/GET/UPDATE thật
  cho identity, post revision, concurrent comment merge và vote buckets.

## Local Contracts

- Chỉ dùng dữ liệu tổng hợp; không đụng hồ sơ người dùng thật.
- Peer test phải tạo thư mục tạm và kill peer trong `finally`.
- Không hardcode hash artifact mới ngoài `SOCIAL_WASM_CODE_HASH_HEX`; test đọc
  artifact committed và so khớp.

## Work Guidance

- `pnpm test` chạy cả suite; riêng protocol: `pnpm run test:protocol`.
- Peer test cần binary `freenet` (`FREENET`, `.bin/freenet`, `PATH`, hoặc
  fallback `../freecord/.bin/freenet`); chạy `node tests/protocol/peer-smoke.ts`.

## Verification

- `node --test tests/protocol/protocol.test.ts`; `node tests/protocol/peer-smoke.ts`.

## Child DOX Index

Không có child doc.
