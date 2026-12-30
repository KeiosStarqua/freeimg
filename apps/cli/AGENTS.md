# apps/cli/

## Purpose

CLI Freeimg (`@freeimg/cli`): upload/download ảnh qua FreeMedia, lệnh social protocol đầy đủ ngang frontend (identity/profile/vault-devices/recovery, post, feed/journal/search, comment/vote kể cả comment, view record/show, follow/mute/block/tag, handle, collection/bookmark, message/inbox/outbox, notify, moderation + local providers/publishers, release registry) và FreeMedia Keeper (track/list/check/repair/backup/daemon).

## Ownership

- `src/index.ts`: parse argv và dispatch command; giữ nguyên `upload <image>` (Share URL + reference JSON) và `download <share-url|token|reference.json> [--out file]`; `--peer-port` mặc định `FREENET_PORT`/7509. Vault passphrase lấy từ `--passphrase` hoặc `FREEIMG_VAULT_PASSPHRASE`; không log passphrase/seed.
- `src/args.ts`: parser `--flag value`, `--flag=value`, flag lặp lại (array).
- `src/keyfile.ts`: key file JSON `{v:1,seed:"<64hex>",devices?:[]}` mode 0600, hoặc vault mã hoá `{v:2,vault:"<envelope>"}` khi có passphrase; `loadKeyFileData`/`saveKeyFileData` giữ seed + device keys; mặc định `FREEIMG_KEY_FILE` hoặc `~/.config/freeimg/identity.json`; `parseSeedInput` nhận 64 hex hoặc 43 base64url.
- `src/vault.ts`: PBKDF2-SHA256 (310k) + AES-256-GCM envelope giống web `vault-crypto.ts` (`{v:1,kdf,cipher}` base64url) cho `identity new/import --passphrase`; device add/revoke re-encrypt payload.
- `src/image.ts`: đọc width/height PNG/GIF/JPEG/WebP trong Node; fail rõ nếu không đọc được.
- `src/media.ts`: tạo `FreeMedia`/`FreeimgSocial` với transport Freenet WS (social + view wasm); đọc wasm artifact trong `packages/contract-artifacts/dist/`.
- `src/social-ops.ts`: logic social thuần, nhận `social`/`key`/`fm` để test với `MemorySocialTransport`/`MemoryMediaTransport`; mirror web: discovery latest/tag + public-feed entry/tombstone + journal cho post; feeds (`loadFeed`/`loadGlobalFeed`/`searchFeed`/`loadFollowingFeed`/`loadAuthorFeed`/`readRecentJournal`) có verify post active/public và `moderateFeed`; profile update (`publishProfileUpdate`, avatar/banner ref budget 4096); comment vote target sha256 giống web, notification comment/reply/mention best-effort; collection add/remove/edit (public/unlisted/private); bookmark private collection; private message dùng `sendForwardSecretPrivateMessage`/`readPrivateInboxSegments` khi có `prekeyStore`, fallback legacy v1; release registry publish/read/resolve.
- `src/prekeys.ts`: `FilePrekeyStore` lưu prekey private theo identity cạnh key file (`<key>.prekeys.json`, mode 0600) cho private message v2 forward-secret.
- `src/outbox.ts`: outbox mã hoá local (`<key>.outbox.json`, mode 0600) bằng `sealPrivateCollection`/`openPrivateCollection` giống web; `inbox` gộp nhận + đã gửi.
- `src/reference.ts`: đọc reference từ JSON inline/file/share link (gồm stable `#/i/<token>`).
- `src/config.ts`: index collection id cục bộ (`FREEIMG_COLLECTIONS_FILE` hoặc `~/.config/freeimg/collections.json`) và state lists cục bộ (`FREEIMG_STATE_FILE` hoặc `~/.config/freeimg/state.json`): following, followingTags, publishers, moderators, blocked, muted; `knownPublishers` = following + publishers + own.
- `src/keeper-cli.ts`: `keeper track|list|check|repair|backup|daemon` dùng `FileStore` tại `--state` (mặc định `FREEIMG_KEEPER_DIR` hoặc `~/.local/share/freeimg/keeper`, mode 0700); `daemon --interval 3600` chạy check+repair và dừng sạch với SIGINT/SIGTERM.
- Test: `tests/cli/commands.test.ts` và `tests/cli/features.test.ts` (ops/helpers với transport in-memory, không cần peer thật).

## Local Contracts

- Chỉ upload public; post upload dùng `socialMediaContext(pubkey)`; comment/avatar/banner dùng public upload reference; avatar/banner reference phải trong budget 4096 byte (CLI upload bytes gốc, không re-encode/thumbnail như browser).
- Upload và post publish (cả UI lẫn CLI) chỉ PUT/ack, không thêm GET kiểm tra trước hay đọc lại sau PUT; GET chỉ ở lệnh xem/tải/probe/keeper; các lệnh đọc/ghi contract đi qua `FreeimgSocial`.
- Không log seed/khóa/passphrase; key file, prekeys, outbox và file tải về ghi mode 0600; state dir Keeper mode 0700.
- Link ổn định dùng `stableUrl()`/`shareUrl()` từ `@freeimg/core`; mặc định `http://127.0.0.1:8789`.
- Social commands đọc/ghi qua `FreeimgSocial` (`@freeimg/protocol`), giữ tương thích schema/merge/cap; discovery `latest` + mỗi tag và public-feed record/tombstone mirror web; journal `YYYY-MM/00001` (retry segment 2 khi `TOO_LARGE`).
- Profile update mirror web: partial flags giữ field cũ; `--avatar none`/`--banner none` rewrite identity ở revision+1 để bỏ field; `identity devices add/revoke` gọi `grantDevice`/`revokeDevice` và lưu device seed vào vault/key file; `export-recovery` in seed b64url.
- Collection entries public/unlisted đúng schema `{postId,addedAt,position}`; private entries nằm trong encrypted payload; bookmark dùng private collection `bookmarks`.
- `view record <postRef> [--time ms]` ghi một view receipt ẩn danh (khoá ephemeral) qua `FreeimgSocial.recordView`; `view show <postRef>` in JSON `{count, viewers}` từ `readViewCount` (16 shard view contract).
- Feed mặc định đọc từ following + publishers + own; `feed`/`search` lọc blocked/muted và áp moderation từ các moderators đã cấu hình; `moderation label/filter` thêm own key vào moderators như web.
- Release registry chỉ publish dưới authority = public key của key hiện tại, revision = prev + 1; `--migrations` nhận JSON inline hoặc `@file`.
- `post`/`comment --image` fail nếu không xác định được kích thước ảnh; không bịa width/height.
- Message send lưu bản gửi vào outbox mã hoá local sau khi gửi thành công; lỗi ghi outbox không làm fail gửi.
- Collection không có tombstone/xoá trên protocol (mirror web, web không có xoá collection); `collection delete` báo rõ giới hạn thay vì xoá giả.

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
