# apps/web/

## Purpose

SPA Fimgur dùng TanStack Start (React 19, TanStack Router, Vite 8, SPA mode giống Freecord), giao diện theo `Fimgur-Design-System-v1.md`, nối đầy đủ FreeMedia v1 và Fimgur Social Protocol v1: identity vault (delegate/local), upload → signed post, feed/trending/following/search/tag/profile/collection, comments/votes, bookmarks mã hoá, notifications, private messages, moderation, release registry và website container build.

## Ownership

- `vite.config.ts`: plugin TanStack Start SPA + plugin nạp `.wasm` thành `Uint8Array`; `FIMGUR_WEBSITE=1` đổi outDir `dist-container`.
- `src/router.tsx`, `src/routes/__root.tsx`, `src/routes/index.tsx`, `src/routes/$.tsx`, `src/server.ts`: router/layout/shell; root giữ basepath `/v1/contract/web/<key>` cho website container.
- `src/app/FimgurApp.tsx`: app shell (64px top bar, 264px desktop sidebar, 4-item bottom nav on mobile). Parse legacy `#i=<token>`, plain views (`#explore`, `#upload`, `#library`, `#albums`, `#bookmarks`, `#notifications`, `#messages`, `#moderation`, `#settings`) và stable social routes từ `@fimgur/core` (`#/p/...`, `#/u/...`, `#/tag/...`, `#/c/...`, `#/search?q=`, `#/following`, `#/trending`, `#/i/...`). Bọc app trong `SessionProvider`.
- `src/features/social/`:
  - `transport.ts`: `LoopbackSocialTransport` gọi `POST /social/put|update|get` (dev) hoặc `FreenetSocialTransport` websocket trực tiếp (website), singleton `FimgurSocial`, `friendlySocialError`.
  - `vault-crypto.ts` + `vault.ts` + `session.tsx`: WebCrypto PBKDF2-SHA256 (310k) + AES-256-GCM envelope, lưu qua `UserVaultDelegate` (website) hoặc localStorage (dev), session React cho create/import/unlock/lock/reset/publish profile/claim handle/device grant-revoke/recovery export.
  - `store.ts`: helper contract-facing cho discovery publish/read, post publish/update/delete, journal, comments, votes, social graph follow/mute/block + tag follow, collections/bookmarks, notifications, private inbox, moderation, handle resolve, local cache lists.
  - `types.ts`: kiểu state/record protocol dùng trong UI.
  - `components.tsx`: `IdentityName` (cache identity), `LazyMedia` (thumbnail lazy qua FreeMedia + context identity), `PostGrid`.
  - `IdentityPanel.tsx`, `PublishersCard.tsx`, `ReleaseCard.tsx`, `PostPanel.tsx`, `FeedPanels.tsx` (Explore/Profile/Collection/Tag/Search/Following/Trending/Bookmarks), `NotificationsPanel.tsx`, `MessagesPanel.tsx`, `ModerationPanel.tsx`.
- `src/features/media/`: transport (loopback HTTP có token hoặc websocket trực tiếp ở website mode), chuẩn bị ảnh WebP + thumbnail, client `FreeMedia` lazy (`mediaClient` cho browse, `uploadClient` transport riêng cho upload) và thông báo lỗi.
- `src/features/upload/`, `viewer/`, `history/`, `explore/`, `albums/`: `upload/upload-manager.tsx` giữ queue/tiến trình/notice/share ở app level để upload tiếp tục khi đổi route; `UploadPanel` chỉ render UI, `UploadChip` hiện progress trên header; Upload tạo post ký + journal + discovery; viewer hỗ trợ legacy token (FIMGUR_CONTEXT) và media reference gắn identity (socialMediaContext); history lưu token/dims/tên + optional authorId/postId để thumbnail/context và mở post đúng; `explore/` giữ placeholder cũ không còn render chính; `albums/` tạo collection public/unlisted/private.
- `src/features/network/`: ánh xạ evidence→status và lưu chọn theme; `src/features/ui/components.tsx`: adapter dùng `@fimgur/ui` cho primitive/pattern dùng chung.
- `src/styles/app.css`: style thuần theo Design System v1 (top bar, sidebar `--f-sidebar-width`, Explore grid, card, post/comment/forms, responsive bottom nav), import `?raw` cùng `@fimgur/design-tokens/tokens.css?raw` và inline để website container tự chứa.
- `scripts/build-website.ts`: build `dist-container` rồi inline JS/CSS/wasm thành `dist-website/index.html` cho `fdev website update`.

## Local Contracts

- Ảnh upload luôn public, MIME PNG/JPEG/WebP/GIF, re-encode WebP (loại EXIF/GPS), giới hạn FreeMedia 20 MiB / 40 MP / 16384 cạnh, thumbnail ≤ 512 px / 32 KiB. Upload social dùng `socialMediaContext(identityId)`; legacy `#i=` vẫn dùng `FIMGUR_CONTEXT`.
- Identity key chỉ lưu dưới dạng encrypted envelope; không ghi seed/passphrase thô vào localStorage, URL hay contract. Website mode lưu qua `fimgur-user-vault` delegate; dev loopback fallback localStorage. Khi chưa có vault hoặc vault đang lock, session giữ guest keypair trong bộ nhớ (không persist) để ký post/action ngay; `create()` dùng lại guest seed để post cũ thuộc identity vừa lưu; lock/reset quay lại guest keypair.
- Tạo identity một cú nhấp: `session.create()` sinh keypair + username mặc định `user-<8 hex>`, mã hoá vault bằng chính recovery key (base64url seed) và publish profile ngay (lỗi publish trả về `CreateResult`, UI cho publish lại). `session.unlock` nhận recovery key (hex/base64url/spaced) hoặc passphrase vault cũ; `importSeed(recovery)` không hỏi passphrase riêng; `exportRecovery()` trả seed 32-byte (không phải secretKey 64-byte). Website transport `timeoutMs` 90s để PUT social contract đầu tiên không timeout lúc node biên dịch wasm.
- Upload page luôn mở upload panel (không chặn bằng IdentityPanel); chọn/drop/paste ảnh tự publish ngay, không có bước bấm Publish riêng; post options (title/description/tags/visibility/content warning) gập trong `<details>` optional, mặc định title lấy từ tên file và visibility public. Khi vault locked, banner nhắc rằng upload dùng guest key kèm link mở Settings để unlock. Upload phải sống qua điều hướng route (state ở `UploadProvider`, không ở `UploadPanel`) và không dùng chung transport tuần tự với browse ảnh (`uploadClient` khác `mediaClient`).
- Không ghi state public chứa dữ liệu riêng tư: private collection/bookmark và private message chỉ chứa ciphertext do protocol SDK tạo; bookmark/collection private giải mã cục bộ bằng owner key.
- Mọi hành động ghi (post/comment/vote/follow/collection/notification/message/moderation/release/handle) đi qua `FimgurSocial`/builder validate; lỗi protocol hiển thị bằng `friendlySocialError`, không âm thầm drop. Journal/notification best-effort được ghi rõ khi không gửi được.
- Không dùng `innerHTML` cho dữ liệu người dùng; hiển thị ảnh qua Blob URL và revoke khi đổi ảnh/unmount; link người dùng chỉ render `http(s)`.
- `build:website` phải fail nếu còn asset ngoài trong HTML container.
- UI tiếng Anh, icon dùng Phosphor theo AGENTS.md gốc, theo Apple HIG, WCAG 2.2 AA.
- Áp dụng design tokens `@fimgur/design-tokens` (`--f-*`) cho mọi style trong `apps/web` và mọi component `@fimgur/ui`: không hardcode hex/rgb hay bộ token song song. `routes/__root.tsx` inline `tokensCss` → `@fimgur/ui/theme.css?raw` → `app.css`; dùng component từ `@fimgur/ui` qua adapter `src/features/ui/components.tsx` trước khi viết primitive mới.
- Discovery không có daemon: client publish discovery index (`latest` + `tag`) bằng chính identity key khi post public; feed đọc index của own + followed + publisher keys cấu hình, verify post contract khi hiển thị. Không bịa index hay metric: tally vote chỉ hiển thị khi đọc từ shard, moderation chỉ áp dụng từ provider đã cấu hình, availability chỉ từ evidence.

## Work Guidance

- Sửa giao diện/luồng: chạy `pnpm --filter @fimgur/web typecheck`, `pnpm run build:web`, `pnpm run build:website`.
- Test liên quan: `pnpm test` (gồm `tests/vault.test.ts`, `tests/server.test.ts`, protocol tests), `node tests/protocol/peer-smoke.ts`.
- Auto deploy: sau khi thay đổi `apps/web` và kiểm chứng xong, tự chạy `pnpm run build:website` rồi `fdev -p 7509 website update ./apps/web/dist-website --key fimgur --timeout 45`; báo URL/kết quả, nếu peer/key không dùng được thì báo rõ chưa publish.
- Contract website live: `CJ36vAjzmxZ4L1NhLQBaT81jaPmjG1bXuaZATQvnNRbU` (key `fimgur`), URL `http://127.0.0.1:7509/v1/contract/web/CJ36vAjzmxZ4L1NhLQBaT81jaPmjG1bXuaZATQvnNRbU/`. Chỉ `website update` với key này; không `init` key mới hay `website publish` lại.

## Verification

- `pnpm --filter @fimgur/web typecheck`; `pnpm run build:web`; `pnpm run build:website`; `pnpm test`; `node tests/protocol/peer-smoke.ts`.

## Child DOX Index

- `src/features/media/AGENTS.md` — transport/chuẩn bị ảnh/client FreeMedia trong trình duyệt.
