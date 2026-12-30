# apps/web/src/features/media/

## Purpose

Lớp media phía trình duyệt cho Fimgur: chuẩn bị ảnh (WebP + thumbnail ≤ 32 KiB) và transport FreeMedia tới node Freenet (loopback HTTP hoặc websocket trong website container).

## Ownership

- `media-transport.ts`: `createMediaTransport()` trả `FreenetMediaTransport` (website mode qua `openFreenetWs` tới cùng host) hoặc `LoopbackTransport` gọi `POST /media/put|get` kèm header `x-fimgur` lấy từ `<meta name="fimgur-token">`.
- `image.ts`: `prepareBrowserImage(file)` decode bằng `createImageBitmap`, kiểm giới hạn pixel/edge, re-encode WebP 0.86 (loại EXIF/GPS), fallback JPEG/PNG đúng MIME/extension khi trình duyệt trả PNG cho WebP (Safari/iOS) để tránh phình ảnh PNG, tạo thumbnail ≤ 512 px và ≤ 32 KiB.
- `client.ts`: `mediaClient()` tạo singleton `FreeMedia` cho browse và `uploadClient()` tạo singleton riêng cho upload (mỗi instance có transport/WS riêng, `MemoryStore` cache theo phiên); `friendlyError(e)` chuyển `MediaError.code` thành câu thông báo, không lộ khóa/tên tệp riêng tư.

## Local Contracts

- Không lưu ảnh/khóa vào localStorage; chỉ lưu lịch sử tham chiếu công khai ở `FimgurApp`.
- Ảnh upload luôn public; từ chối MIME ngoài PNG/JPEG/WebP/GIF; không render SVG/HTML.
- Transport lỗi phải ném `MediaError` để UI hiển thị mã lỗi đúng.

## Work Guidance

- Sửa giới hạn ảnh/thumbnail phải khớp `packages/media/src/protocol.ts` (`LIMITS`).

## Verification

- `pnpm --filter @fimgur/web typecheck`; test tổng qua `pnpm test`.

## Child DOX Index

Không có child doc.
