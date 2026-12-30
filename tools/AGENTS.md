# tools/

## Purpose

Công cụ phát triển cục bộ: loopback dev server, lab peer Freenet, script build contract/setup binary.

## Ownership

- `dev-server/server.ts`: HTTP server bind `127.0.0.1` (mặc định 8789), serve SPA đã build từ `apps/web/dist`, chèn meta token phiên, chặn Host/Origin/Sec-Fetch-Site cross-site, bật CSP (`connect-src 'self' https://i.imgur.com` để upload ảnh từ URL Imgur trực tiếp), và bridge `POST /media/put|get` (`FreenetMediaTransport`, transport ghi/đọc riêng để GET browse không xếp hàng sau PUT upload) cùng `POST /social/put|update|get` (`FreenetSocialTransport` với social + view wasm) (JSON, header `x-freeimg`, body ≤ 2 MB) tới peer mặc định 7509.
- `lab/peer.ts`: spawn `freenet local` cô lập với thư mục tạm, chờ websocket `/v1/contract/command`; tìm binary `.bin/freenet`, `FREENET`, fallback `../freecord/.bin/freenet`.
- `scripts/contract.sh`: build wasm `fimgur-media-object`, `fimgur-social-object`, `fimgur-view-object` và `fimgur-user-vault` (delegate), copy vào `packages/contract-artifacts/dist/`, kiểm tra export contract (`validate_state`/`update_state`/`summarize_state`/`get_state_delta`) và export `process` của delegate.
- `scripts/setup-linux.sh`: tải `freenet`/`fdev` 1.0.0 đã ghim SHA-256 vào `.bin/`.

## Local Contracts

- Dev server không mở ra LAN/Internet, không thêm route thực thi lệnh; mọi request media cần token + same-origin.
- Không sửa wasm bằng tay; build qua script (pueue group `rust`).

## Work Guidance

- Dev server build web khi thiếu/cũ; để chạy tay: `pnpm start`.
- Test dev server: `node --test tests/server.test.ts` (client giả, không cần peer).

## Verification

- `node --test tests/server.test.ts`; `pnpm run build:website`.

## Child DOX Index

Không có child doc.
