# apps/cli/

## Purpose

CLI Fimgur (`@fimgur/cli`): upload/download ảnh qua FreeMedia, lệnh social protocol (identity, post, comment, vote, follow, handle, collection/bookmark, message/inbox, notify, moderation, search) và FreeMedia Keeper (track/list/check/repair/backup/daemon).

## Ownership

- `src/index.ts`: parse argv và dispatch command; giữ nguyên `upload <image>` (Share URL + reference JSON) và `download <share-url|token|reference.json> [--out file]`; `--peer-port` mặc định `FREENET_PORT`/7509.
- `src/args.ts`: parser `--flag value`, `--flag=value`, flag lặp lại (array).
- `src/keyfile.ts`: key file JSON `{v:1,seed:"<64hex>"}` mode 0600, mặc định `FIMGUR_KEY_FILE` hoặc `~/.config/fimgur/identity.json`; `parseSeedInput` nhận 64 hex hoặc 43 base64url. Không log seed.
- `src/image.ts`: đọc width/height PNG/GIF/JPEG/WebP trong Node; fail rõ nếu không đọc được.
- `src/media.ts`: tạo `FreeMedia`/`FimgurSocial` với transport Freenet WS; đọc wasm artifact trong `packages/contract-artifacts/dist/`.
- `src/social-ops.ts`: logic social thuần, nhận `social`/`key`/`fm` để test với `MemorySocialTransport`/`MemoryMediaTransport`; mirror web `publishDiscoveryForPost`, journal best-effort, bookmark private collection; message dùng `sendForwardSecretPrivateMessage`/`readPrivateInboxSegments` khi có `prekeyStore`, fallback legacy v1 không có store.
- `src/prekeys.ts`: `FilePrekeyStore` lưu prekey private theo identity cạnh key file (`<key>.prekeys.json`, mode 0600) cho private message v2 forward-secret.
- `src/reference.ts`: đọc reference từ JSON inline/file/share link (gồm stable `#/i/<token>`).
- `src/config.ts`: index collection id cục bộ (`FIMGUR_COLLECTIONS_FILE` hoặc `~/.config/fimgur/collections.json`).
- `src/keeper-cli.ts`: `keeper track|list|check|repair|backup|daemon` dùng `FileStore` tại `--state` (mặc định `FIMGUR_KEEPER_DIR` hoặc `~/.local/share/fimgur/keeper`, mode 0700); `daemon --interval 3600` chạy check+repair và dừng sạch với SIGINT/SIGTERM.
- Test: `tests/cli/commands.test.ts` (ops/helpers với transport in-memory, không cần peer thật).

## Local Contracts

- Chỉ upload public; post upload dùng `socialMediaContext(pubkey)`; comment image dùng public upload reference làm `attachment`.
- Upload và post publish (cả UI lẫn CLI) chỉ PUT/ack, không thêm GET kiểm tra trước hay đọc lại sau PUT; GET chỉ ở lệnh xem/tải/probe/keeper.
- Không log seed/khóa; key file và file tải về ghi mode 0600; state dir Keeper mode 0700.
- Link ổn định dùng `stableUrl()`/`shareUrl()` từ `@fimgur/core`; mặc định `http://127.0.0.1:8789`.
- Social commands đọc/ghi qua `FimgurSocial` (`@fimgur/protocol`), giữ tương thích schema/merge/cap; discovery `latest` + mỗi tag, journal `YYYY-MM/00001` (retry segment 2 khi `TOO_LARGE`).
- `post`/`comment --image` fail nếu không xác định được kích thước ảnh; không bịa width/height.

## Work Guidance

- Thêm lệnh social: đặt logic trong `social-ops.ts` (nhận client/key) rồi nối CLI trong `index.ts`; cập nhật usage và test `tests/cli/`.
- `identity new`/`import` không cần peer nếu không có `--username`; các lệnh khác mở WS tới peer (`--peer-port`).
- `keeper` commands cần peer; `keeper list` vẫn đọc state local nhưng vẫn dựng transport.

## Verification

- `node --test tests/cli/*.test.ts`
- `node apps/cli/src/index.ts --help`; `node apps/cli/src/index.ts keeper --help`
- Smoke peer cô lập: upload + download đối chiếu byte; keeper track/check/repair trên share link.

## Child DOX Index

Không có child doc.
