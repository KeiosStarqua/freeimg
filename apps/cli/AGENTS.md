# apps/cli/

## Purpose

CLI Fimgur (`@fimgur/cli`): upload ảnh public lên Freenet qua FreeMedia và download ảnh từ link/token/reference đã xác minh.

## Ownership

- `src/index.ts`: command `upload <image>` (png/jpg/jpeg/webp/gif, in ra Share URL + reference JSON) và `download <share-url|token|reference.json> [--out file]`, `--peer-port` (mặc định `FREENET_PORT`/7509). Đọc artifact wasm từ `packages/contract-artifacts/dist/fimgur-media-object.wasm`, đóng transport sau mỗi lệnh.

## Local Contracts

- Chỉ upload public với context `FIMGUR_CONTEXT`; không log khóa; file tải về ghi mode 0600.
- Link chia sẻ dùng `shareUrl()` từ `@fimgur/core` (mặc định `http://127.0.0.1:8789`).

## Work Guidance

Không có hướng dẫn riêng.

## Verification

- `node apps/cli/src/index.ts --help`; smoke với peer cô lập upload + download đối chiếu byte.

## Child DOX Index

Không có child doc.
