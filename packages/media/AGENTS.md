# packages/media/

## Purpose

Thư viện TypeScript `@freeimg/media` (copy logic FreeMedia v1 từ Freecord): deterministic CBOR, object commitment/params, RS GF(256), AES-256-GCM/HKDF, manifest/roundtrip, transport contract bất biến (memory + Freenet), journal/cache/pin/probe/repair, export/import và custodian logic.

## Ownership

- `src/protocol.ts`: limits, `FMOB` 42-byte params, ObjectRef, key derivation `blake3(wasmHash‖params)`, allowlist `WASM_CODE_HASH_HEX`, MIME/filename/size/descriptor validation.
- `src/cbor.ts`, `src/crypto.ts`, `src/rs.ts`: codec/primitives; `src/prepare.ts`, `src/manifest.ts`, `src/reference.ts`: object/manifest/reference creation.
- `src/media.ts`: `FreeMedia` (prepare/upload/download/thumbnail/pin/probe/repair/export/import/commitJob); `upload` PUT object song song tối đa `LIMITS.activeTransfers` (2) rồi phase `PUT_ACKED`/`COMMITTED`, không VERIFYING/readback GET (GET verify chỉ ở download/probe/repair/keeper); `src/transport.ts`, `src/freenet.ts`: transport; `putImmutable` PUT thẳng sau validate, không existence GET; `src/store.ts`, `src/store-file.ts`: MemoryStore/FileStore/vault; `src/custodian.ts`: offer/receipt/catalog/check.
- `src/keeper.ts`: `Keeper` (`track`/`list`/`check`/`repair`/`backup`/`runOnce`) export qua subpath `@freeimg/media/keeper` (không re-export từ `src/index.ts` để bundle browser không kéo Node-only module); metadata dưới key `keeper:media:<mediaIdHex>`, lưu `keeper:last-check`/`keeper:last-repair`; track gọi `fm.describe` + `fm.pin`; check gọi `fm.probe` (lỗi từng item không abort, status gồm `MANIFEST_UNAVAILABLE`); repair mặc định chỉ item chưa `VERIFIED` (`all:true` để repair tất cả); backup ghi `keeper-backup.json` + copy toàn bộ store qua `node:fs/promises` dynamic import (Node-only, `index.ts` vẫn không import tĩnh `node:fs`).

## Local Contracts

- Không thêm primitive mã hóa/finite-field mới; chỉ dùng `@noble/*` đã pin và RS GF(256) `0x11d` profile `fm-rs-gf256-v1`.
- Mọi object verify code allowlist + params + derived key + SHA-256 trước khi cache/dùng/repair; không tin ref/salt/hash từ manifest trước khi verify.
- Private: DEK 32 B mỗi job; domain keys HKDF; nonce 4 zero + uint64 BE index; AAD CBOR; không ghi plaintext private vào store bền (vault seal).
- `index.ts` không import `node:fs`; `store-file.ts` tách riêng cho Node.
- Lỗi websocket connect (`Freenet connection timeout`/`Freenet disconnected`) được `FreenetMediaTransport` classify thành `TIMEOUT`/`OFFLINE`; node báo not found/missing/unknown contract/not hosted là `NOT_FOUND`; "could not get the contract"/"no fetch was started" là `TIMEOUT` để `_fetchRef` retry; `download` fetch các data shard trong stripe song song.

## Work Guidance

- Sửa logic: chạy `node --test tests/media/*.test.ts` (gồm `keeper.test.ts`) và `node tests/media/peer-smoke.ts` (peer cô lập).
- Đổi wasm: build qua `bash tools/scripts/contract.sh` (pueue `rust`), cập nhật `WASM_CODE_HASH_HEX` nếu hash đổi, cập nhật `docs/free-media/*`.

## Verification

- `node --test tests/media/*.test.ts`; `node tests/media/peer-smoke.ts`.

## Child DOX Index

Không có child doc.
