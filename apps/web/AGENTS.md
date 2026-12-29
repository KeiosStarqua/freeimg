# apps/web/

## Purpose

SPA Fimgur dùng TanStack Start (React 19, TanStack Router, Vite 8, SPA mode giống Freecord), giao diện theo `Fimgur-Design-System-v1.md`: upload ảnh lên Freenet qua FreeMedia, tạo link chia sẻ dạng `#i=<token>`, xem/tải ảnh từ link đã xác minh, thư viện cục bộ và các bề mặt Explore/Albums/Settings trung thực với backend hiện có.

## Ownership

- `vite.config.ts`: plugin TanStack Start SPA + plugin nạp `.wasm` thành `Uint8Array`; `FIMGUR_WEBSITE=1` đổi outDir `dist-container`.
- `src/router.tsx`, `src/routes/__root.tsx`, `src/routes/index.tsx`, `src/routes/$.tsx`, `src/server.ts`: router/layout/shell; root giữ basepath `/v1/contract/web/<key>` cho website container.
- `src/app/FimgurApp.tsx`: app shell (64px top bar, 264px desktop sidebar, 4-item bottom nav on mobile, views upload/explore/library/albums/settings, default view Explore), reads `#i=<token>` for viewer and `#<view>` for navigation. Search, notifications, Trending/Following/Bookmarks, and topics are disabled with index-unavailable labels because no discovery backend exists.
- `src/features/media/`: transport (loopback HTTP có token hoặc websocket trực tiếp ở website mode), chuẩn bị ảnh WebP + thumbnail, client `FreeMedia` lazy và thông báo lỗi.
- `src/features/upload/`, `viewer/`, `history/`, `explore/`, `albums/`: các panel tính năng; lịch sử chỉ lưu token/name/dims trong localStorage, thumbnail tải thật từ Freenet. `ExplorePanel` hiển thị gallery của các upload cục bộ (cùng `HistoryPanel`, lazy thumbnail, empty state khi chưa có) thay vì bịa nội dung/đếm tương tác.
- `src/features/network/`: ánh xạ evidence→status và lưu chọn theme; `src/features/ui/components.tsx`: adapter dùng `@fimgur/ui` cho các primitive/pattern dùng chung (StatusBadge→NetworkStatus, EmptyState, Toast, Dialog, IconButton, CopyButton→Button, ContractDetails).
- `src/styles/app.css`: style thuần theo Design System v1 (top bar, sidebar `--f-sidebar-width`, Explore grid, card, responsive bottom nav), import `?raw` cùng `@fimgur/design-tokens/tokens.css?raw` và inline để website container tự chứa.
- `scripts/build-website.ts`: build `dist-container` rồi inline JS/CSS thành `dist-website/index.html` cho `fdev website update`.

## Local Contracts

- Ảnh upload luôn public, MIME PNG/JPEG/WebP/GIF, re-encode WebP (loại EXIF/GPS), giới hạn FreeMedia 20 MiB / 40 MP / 16384 cạnh, thumbnail ≤ 512 px / 32 KiB.
- Không dùng `innerHTML` cho dữ liệu người dùng; hiển thị ảnh qua Blob URL và revoke khi đổi ảnh/unmount.
- `build:website` phải fail nếu còn asset ngoài trong HTML container.
- UI tiếng Anh, icon dùng Phosphor theo AGENTS.md gốc, theo Apple HIG, WCAG 2.2 AA.
- Áp dụng design tokens `@fimgur/design-tokens` (`--f-*`) cho mọi style trong `apps/web` và mọi component `@fimgur/ui`: không hardcode hex/rgb hay bộ token song song. `routes/__root.tsx` inline `tokensCss` → `@fimgur/ui/theme.css?raw` → `app.css`; dùng component từ `@fimgur/ui` qua adapter `src/features/ui/components.tsx` trước khi viết primitive mới.
- Không bịa discovery index, album, reaction hay comment: các bề mặt chưa có backend phải báo trạng thái không khả dụng thật; mọi trạng thái mạng phải suy từ evidence thực tế.

## Work Guidance

- Sửa giao diện/luồng: chạy `pnpm --filter @fimgur/web typecheck`, `pnpm run build:web`, `pnpm run build:website`.
- Auto deploy: sau khi thay đổi `apps/web` và kiểm chứng xong, tự chạy `pnpm run build:website` rồi `fdev -p 7509 website update ./apps/web/dist-website --key fimgur --timeout 45`; báo URL/kết quả, nếu peer/key không dùng được thì báo rõ chưa publish.

## Verification

- `pnpm --filter @fimgur/web typecheck`; `pnpm run build:website`; `node --test tests/share.test.ts`.

## Child DOX Index

- `src/features/media/AGENTS.md` — transport/chuẩn bị ảnh/client FreeMedia trong trình duyệt.
