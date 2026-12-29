# apps/web/

## Purpose

SPA Fimgur dùng TanStack Start (React 19, TanStack Router, Vite 8, SPA mode giống Freecord): upload ảnh lên Freenet qua FreeMedia, tạo link chia sẻ dạng `#i=<token>`, và xem/tải ảnh từ link đã xác minh.

## Ownership

- `vite.config.ts`: plugin TanStack Start SPA + plugin nạp `.wasm` thành `Uint8Array`; `FIMGUR_WEBSITE=1` đổi outDir `dist-container`.
- `src/router.tsx`, `src/routes/__root.tsx`, `src/routes/index.tsx`, `src/routes/$.tsx`, `src/server.ts`: router/layout/shell; root giữ basepath `/v1/contract/web/<key>` cho website container.
- `src/app/FimgurApp.tsx`: layout chính, đọc token từ `location.hash` `#i=...`, render `UploadPanel`, `ViewerPanel`, `HistoryPanel`.
- `src/features/media/`: transport (loopback HTTP có token hoặc websocket trực tiếp ở website mode), chuẩn bị ảnh WebP + thumbnail, client `FreeMedia` lazy và thông báo lỗi.
- `src/features/upload/`, `viewer/`, `history/`: các panel tính năng; lịch sử chỉ lưu token/name/dims trong localStorage.
- `src/styles/app.css`: style thuần (import `?raw` và inline để website container tự chứa).
- `scripts/build-website.ts`: build `dist-container` rồi inline JS/CSS thành `dist-website/index.html` cho `fdev website update`.

## Local Contracts

- Ảnh upload luôn public, MIME PNG/JPEG/WebP/GIF, re-encode WebP (loại EXIF/GPS), giới hạn FreeMedia 20 MiB / 40 MP / 16384 cạnh, thumbnail ≤ 512 px / 32 KiB.
- Không dùng `innerHTML` cho dữ liệu người dùng; hiển thị ảnh qua Blob URL và revoke khi đổi ảnh/unmount.
- `build:website` phải fail nếu còn asset ngoài trong HTML container.
- UI tiếng Anh, dùng Phosphor nếu thêm icon, theo Apple HIG.

## Work Guidance

- Sửa giao diện/luồng: chạy `pnpm --filter @fimgur/web typecheck`, `pnpm run build:web`, `pnpm run build:website`.
- Website container publish (khi cần): `fdev -p 7509 website update ./apps/web/dist-website --key fimgur --timeout 45`.

## Verification

- `pnpm --filter @fimgur/web typecheck`; `pnpm run build:website`; `node --test tests/share.test.ts`.

## Child DOX Index

- `src/features/media/AGENTS.md` — transport/chuẩn bị ảnh/client FreeMedia trong trình duyệt.
