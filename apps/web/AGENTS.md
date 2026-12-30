# apps/web/

## Purpose

SPA Fimgur dùng TanStack Start (React 19, TanStack Router, Vite 8, SPA mode giống Freecord), giao diện theo `Fimgur-Design-System-v1.md`, nối đầy đủ FreeMedia v1 và Fimgur Social Protocol v1: identity vault/guest key, avatar/banner, upload → signed post (tiếp tục chạy khi chuyển trang), feed/trending/top/following/search/tag/profile/collection, comments/votes, bookmarks mã hoá, notifications, forward-secret private messages + outbox mã hoá, moderation, release registry và website container build.

## Ownership

- `vite.config.ts`: plugin TanStack Start SPA + plugin nạp `.wasm` thành `Uint8Array`; `FIMGUR_WEBSITE=1` đổi outDir `dist-container`.
- `src/routes/__root.tsx`, `src/routes/index.tsx`, `src/routes/$.tsx`, `src/router.tsx`, `src/server.ts`: router/layout/shell; root giữ basepath `/v1/contract/web/<key>` cho website container, inline tokens/UI/app CSS, favicon data-URI từ token.
- `src/app/FimgurApp.tsx`: app shell (64px top bar brand/search/Upload/UploadChip/notifications/messages/avatar, 264px desktop sidebar theo nhóm Browse/Your space/Inbox/Trust + Topics + identity footer, 4-item bottom nav on mobile). Parse legacy `#i=<token>`, plain views (`#explore`, `#upload`, `#library`, `#albums`, `#bookmarks`, `#notifications`, `#messages`, `#moderation`, `#settings`) và stable social routes từ `@fimgur/core` (`#/p/...`, `#/u/...`, `#/tag/...`, `#/c/...`, `#/search?q=`, `#/following`, `#/trending`, `#/i/...`). Bọc `SessionProvider` và `UploadProvider`.
- `src/features/upload/`:
  - `upload-manager.tsx`: `UploadProvider`/`useUpload`, queue ảnh + options (title/description/tags/visibility/contentWarning) tồn tại trong bộ nhớ khi chuyển route, prepare/upload FreeMedia (PUT/ack-only, không GET verify) → publish signed post (indexing/journal chạy nền sau khi post contract xong), progress/evidence `acknowledged` ("Published"), đo `elapsedMs` từ lúc bắt đầu xử lý tới khi publish post xong (`formatDuration` trong `network/status.ts`), toast/share; không lưu bytes ảnh.
  - `UploadPanel.tsx`: dropzone/paste/file input, queue ở `#upload`, `<details>` Post options, Share card (hiện thời gian upload thành công); `UploadChip` hiện tiến độ upload đang chạy trên header khi rời trang upload.
  - `../media/client.ts`: `mediaClient()` cho đọc ảnh, `uploadClient()` transport riêng cho upload; website mode dùng websocket trực tiếp (upload pool 2 connection song song), loopback dùng bridge `/media/*`.
- `src/features/social/`:
  - `transport.ts`: `LoopbackSocialTransport` gọi `POST /social/put|update|get` (dev) hoặc `FreenetSocialTransport` websocket trực tiếp (website), singleton `FimgurSocial`, `friendlySocialError`; reconnect khi cached socket đã đóng.
  - `vault-crypto.ts` + `vault.ts` + `session.tsx`: WebCrypto PBKDF2-SHA256 (310k) + AES-256-GCM envelope; website mode mỗi thao tác vault mở một kết nối delegate ngắn hạn rồi đóng (`UserVaultDelegate`), dev fallback localStorage. Session có guest key trong bộ nhớ (chưa lưu vault vẫn upload được), `create()` một click (vault mã hoá bằng chính recovery key), `importSeed()`, `unlock(recovery key/passphrase cũ)`, `lock` quay về guest key, `resetVault`, `publishProfile` (avatar/banner set/keep/remove), `claimHandle`, `addDevice`/`revokeDevice`, `exportRecovery`; `SessionProvider` tự publish prekey bundle khi unlock/create.
  - `IdentityPanel.tsx` + `ImageUploadField.tsx` + `avatar.ts`: onboarding một click/import recovery key; profile form, handle claim, avatar (≤256px square WebP) và banner (≤1200×400 WebP) upload thành FreeMedia reference ≤4096 B, xoá bằng revision+1 `publishIdentity`; vault/recovery reveal, device keys trong details, destructive confirms bằng dialog.
  - `prekeys.ts`, `outbox.ts`: `PrekeyStore` localStorage theo identity cho private prekeys; outbox mã hoá bằng identity key (`sealPrivateCollection`, collection `outbox`) giữ bản gửi, không ghi plaintext.
  - `store.ts`: helper contract-facing cho discovery publish/read (`latest`/`trending`/`top`/`tag`/`search`), global public feed publish/read (`publishPublicFeedForPost`, `collectPublicFeed`/`loadGlobalFeed`, `mergeFeedItems`), post publish/update/delete (indexing discovery/public-feed/journal sau `publishPost` được queue tuần tự trên background client, không block upload result; update/delete vẫn await queue đó), journal, comments, votes, social graph/tag follow, collections/bookmarks, notifications, private inbox (`sendForwardSecretPrivateMessage`, `readPrivateInboxSegments` với prekey store), moderation, handle resolve, local lists/cache; `readOwnMessages` gộp cả inbox và outbox ở panel.
  - `types.ts`: kiểu state/record protocol dùng trong UI.
  - `components.tsx`: `IdentityAvatar`/`IdentityBanner`/`MediaImage` (thumbnail, fallback full image), `IdentityName` (avatar optional), `LazyMedia` (thumbnail hoặc full), `PostGrid`, `PostGridSkeleton`, cache + subscription identity.
  - `FeedPanels.tsx`: Explore (Latest/Top + topic chips, gộp global public feed), Trending (đọc `trending`, fallback score trong `latest` + global feed), Following (user + tag), Tag (gộp global feed theo tag), Search (đọc `search` bucket token, fallback quét `latest` + global feed, resolve handle), Profile (banner/avatar hero, follow/message/more menu, posts từ index + global feed, activity log details), Collection (public/unlisted/private), Bookmarks.
  - `PostPanel.tsx`: post detail 2 cột media 65% / sidebar 35%, media full-resolution, content-warning/moderation guard, vote/bookmark/collect dialog, copy link, author actions disclosure, edit/delete confirm, comments có reply/edit/delete/tombstone/vote/attachment/sort, report.
  - `MessagesPanel.tsx`: inbox hai cột (conversation list + thread), compose/reply, gửi forward-secret khi recipient có prekey bundle (legacy fallback), bubble sent/received, outbox đã mã hoá.
  - `IdentityPanel.tsx`, `NotificationsPanel.tsx`, `ModerationPanel.tsx`, `AlbumsPanel.tsx`, `PublishersCard.tsx`, `ReleaseCard.tsx`.
- `src/features/media/`: transport (loopback HTTP có token hoặc websocket trực tiếp ở website mode), chuẩn bị ảnh WebP + thumbnail, client `FreeMedia` lazy và thông báo lỗi.
- `src/features/viewer/`, `history/`, `albums/`: upload history local (token/tên/kích thước/author/post), viewer legacy token + social reference, albums panel tạo collection public/unlisted/private.
- `src/features/network/status.ts`/`theme.ts`: ánh xạ evidence→availability/status label, lưu theme `fimgur.theme.v1`.
- `src/features/ui/components.tsx`: adapter dùng `@fimgur/ui` (`Dialog`, `ConfirmDialog`, `Toast`, `CopyButton`, `EmptyState`, `StatusBadge`, `ContractDetails`).
- `src/styles/app.css`: CSS theo Design System v1 (top bar, sidebar, grids, profile hero, post 2 cột, messages, auth, upload queue/share, viewer, responsive mobile), chỉ dùng token `--f-*`; import `?raw` cùng tokens/ui CSS inline cho website container.
- `scripts/build-website.ts`: build `dist-container` rồi inline JS/CSS/wasm thành `dist-website/index.html` cho `fdev website update`.

## Local Contracts

- Ảnh upload luôn public, MIME PNG/JPEG/WebP/GIF, ưu tiên re-encode WebP (loại EXIF/GPS), fallback JPEG/PNG đúng MIME khi trình duyệt không encode được WebP (iOS/Safari trả PNG cho `toBlob('image/webp')`), giới hạn FreeMedia 20 MiB / 40 MP / 16384 cạnh, thumbnail ≤ 512 px / 32 KiB. Upload social dùng `socialMediaContext(identityId)`; legacy `#i=` vẫn dùng `FIMGUR_CONTEXT`. Avatar/banner cũng là ảnh public qua FreeMedia, reference ≤ 4096 B. Upload/post chỉ chờ node PUT/ack (không thêm GET kiểm tra trước/sau PUT); evidence sau upload là `acknowledged` ("Published"), không phải `verified`.
- Identity: guest key chỉ nằm trong bộ nhớ (không ghi đĩa); vault được mã hoá PBKDF2-SHA256 + AES-256-GCM, mới tạo dùng recovery key làm secret, vault cũ có passphrase vẫn unlock; website mode lưu qua delegate `fimgur-user-vault` (mỗi thao tác một kết nối ngắn hạn), dev loopback fallback localStorage. Không ghi seed/passphrase thô vào localStorage, URL hay contract.
- Không ghi state public chứa dữ liệu riêng tư: private collection/bookmark, private message, prekey bundle chỉ chứa ciphertext/public key đã ký; outbox gửi mã hoá bằng identity key; prekey private lưu localStorage theo identity và bị xoá khi OTK dùng xong.
- Mọi hành động ghi (post/comment/vote/follow/collection/notification/message/moderation/release/handle/profile) đi qua `FimgurSocial`/builder validate; lỗi protocol hiển thị bằng `friendlySocialError`, không âm thầm drop. Journal/notification/background discovery là best-effort được ghi rõ khi không gửi được. Comment publish lạc quan (optimistic): ký sẵn record, lưu vào pending queue (delegate wrapper hoặc localStorage dev) trước khi ghi contract; comment hiện ngay kèm "sending…", reload khôi phục và retry bằng signed record kể cả khi guest key đổi; journal/notification gửi qua transport nền riêng; `putRecord` UPDATE trước, chỉ PUT khi contract chưa tồn tại.
- Không dùng `innerHTML` cho dữ liệu người dùng; hiển thị ảnh qua Blob URL và revoke khi đổi/unmount; link người dùng chỉ render `http(s)`.
- `build:website` phải fail nếu còn asset ngoài trong HTML container.
- UI tiếng Anh, icon dùng Phosphor theo AGENTS.md gốc, theo Apple HIG, WCAG 2.2 AA (skip link, focus ring, 44px targets, aria labels/pressed/current, reduced motion).
- Áp dụng design tokens `@fimgur/design-tokens` (`--f-*`) cho mọi style trong `apps/web` và mọi component `@fimgur/ui`: không hardcode hex/rgb hay bộ token song song. `routes/__root.tsx` inline `tokensCss` → `@fimgur/ui/theme.css?raw` → `app.css`; dùng component từ `@fimgur/ui` qua adapter `src/features/ui/components.tsx` trước khi viết primitive mới.
- Discovery: web publish `latest` + `tag` index dưới identity key khi post public, đồng thời publish entry ký vào global public feed (record-log `public-feed`, day UTC + shard `publicFeedShard(authorId)`; update/delete bump revision với tombstone `deleted:true`). Feeds đọc `latest`/`trending`/`top`/`tag`/`search` từ own + followed + publisher cấu hình (có thể là `apps/indexer`) và gộp global public feed (mặc định 2 ngày gần nhất × 4 shard, `loadGlobalFeed`/`collectPublicFeed`), verify post contract khi hiển thị, fallback `latest` local cho trending/search khi chưa có indexer. Own publisher id chỉ lấy từ `session.key.publicKeyHex` khi `!session.ephemeral` (identity đã lưu/unlock); guest key locked/no-vault đổi mỗi lần reload nên không query discovery index của nó (contract không tồn tại làm feed chậm 5–13s), nhưng post guest vẫn xuất hiện qua global public feed. Không bịa index/metric: tally vote chỉ hiển thị khi đọc từ shard, moderation chỉ áp dụng từ provider đã cấu hình, availability chỉ từ evidence.

## Work Guidance

- Sửa giao diện/luồng: chạy `pnpm --filter @fimgur/web typecheck`, `pnpm run build:web`, `pnpm run build:website`; chụp light/dark desktop/mobile (`impeccable shot`).
- Test liên quan: `pnpm test` (gồm `tests/vault.test.ts`, `tests/outbox.test.ts`, `tests/avatar.test.ts`, `tests/server.test.ts`, protocol/media/cli/indexer tests), `node tests/protocol/peer-smoke.ts`.
- Website container thật: build `dist-website`, publish lên peer cô lập rồi mở URL `/v1/contract/web/<key>/` trong Chromium headless; kiểm tra iframe shell, tạo identity qua delegate WebApp, reload + unlock, upload post; xóa temp dir/peer/browser sau test.
- Auto deploy: sau khi thay đổi `apps/web` và kiểm chứng xong, tự chạy `pnpm run build:website` rồi `fdev -p 7509 website update ./apps/web/dist-website --key fimgur --timeout 45`; báo URL/kết quả, nếu peer/key không dùng được thì báo rõ chưa publish.
- Contract website live: `CJ36vAjzmxZ4L1NhLQBaT81jaPmjG1bXuaZATQvnNRbU` (key `fimgur`), URL `http://127.0.0.1:7509/v1/contract/web/CJ36vAjzmxZ4L1NhLQBaT81jaPmjG1bXuaZATQvnNRbU/`. Chỉ `website update` với key này; không `init` key mới hay `website publish` lại.

## Verification

- `pnpm --filter @fimgur/web typecheck`; `pnpm run build:web`; `pnpm run build:website`; `pnpm test`; `node tests/protocol/peer-smoke.ts`.
- Container click-through test: tạo identity một click qua delegate, reload/unlock bằng recovery key, upload → Share post trong iframe Freenet; không còn headless Chromium/peer tạm sau khi xong.

## Child DOX Index

- `src/features/media/AGENTS.md` — transport/chuẩn bị ảnh/client FreeMedia trong trình duyệt.
