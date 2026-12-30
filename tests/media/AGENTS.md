# tests/media/

## Purpose

Unit test (node:test) cho `@freeimg/media` và peer smoke test trên Freenet node cô lập.

## Ownership

- `protocol.test.ts`: CBOR/base64url/params/key/descriptor/HKDF/AES-GCM/RS vectors, hash artifact wasm.
- `media.test.ts`: public/private roundtrip, giới hạn, erasure recovery, PUT song song theo `activeTransfers`, resume/custodian/pin/export; `tests/share.test.ts` kiểm `uploadPublicImage` PUT-only không readback GET.
- `keeper.test.ts`: `Keeper` track/list/check/repair/backup với `MemoryMediaTransport`/`FileStore` và manifest unavailable isolation.
- `peer-smoke.ts`: spawn peer tạm (`tools/lab/peer.ts`), PUT/GET contract thật, private roundtrip và Freeimg public image roundtrip.

## Local Contracts

- Chỉ dùng dữ liệu tổng hợp; không đụng thư mục hồ sơ người dùng thật.
- Test phải tạo thư mục tạm và kill peer trong `finally`.

## Work Guidance

- Chạy `node --test tests/media/*.test.ts`; peer test cần binary freenet (`.bin/freenet`, `FREENET`, hoặc fallback `../freecord/.bin/freenet`).

## Verification

- `pnpm test`; `node tests/media/peer-smoke.ts`.

## Child DOX Index

Không có child doc.
