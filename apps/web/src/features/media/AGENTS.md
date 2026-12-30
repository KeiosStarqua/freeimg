# apps/web/src/features/media/

## Purpose

Lớp media phía trình duyệt cho Freeimg: chuẩn bị ảnh (WebP + thumbnail ≤ 32 KiB) và transport FreeMedia tới node Freenet (loopback HTTP hoặc websocket trong website container).

## Ownership

- `media-transport.ts`: `createMediaTransport({ connections })` trả `FreenetMediaTransport` / `PooledMediaTransport` nhiều websocket độc lập (mỗi connection vẫn FIFO serialize) ở website mode, hoặc `LoopbackTransport` gọi `POST /media/put|get` kèm header `x-freeimg` lấy từ `<meta name="freeimg-token">`.
- `image.ts`: `prepareBrowserImage(file)` decode bằng `createImageBitmap`, kiểm giới hạn pixel/edge, re-encode WebP 0.86 (loại EXIF/GPS), fallback JPEG/PNG đúng MIME/extension khi trình duyệt trả PNG cho WebP (Safari/iOS) để tránh phình ảnh PNG, tạo thumbnail ≤ 512 px và ≤ 32 KiB.
- `client.ts`: `mediaClient()` tạo singleton `FreeMedia` với pool 12 connection cho browse để thumbnail trong gallery tải song song, và `uploadClient()` tạo singleton riêng cho upload với pool 2 connection khớp `LIMITS.activeTransfers` (mỗi instance có `MemoryStore` cache theo phiên); `friendlyError(e)` chuyển `MediaError.code` thành câu thông báo, không lộ khóa/tên tệp riêng tư; riêng `INVALID` giữ message gốc (timeout/kết nối nodal không bị báo nhầm thành link Freeimg sai), chỉ fallback câu "This link is not a valid Freeimg reference." khi không có message.

## Local Contracts

- Không lưu ảnh/khóa vào localStorage; chỉ lưu lịch sử tham chiếu công khai ở `FreeimgApp`.
- Ảnh upload luôn public; từ chối MIME ngoài PNG/JPEG/WebP/GIF; không render SVG/HTML.
- Upload chỉ PUT và chờ ack node, không GET kiểm tra tồn tại/readback; GET chỉ chạy khi người dùng xem/tải ảnh hoặc probe/keeper.
- Transport lỗi phải ném `MediaError` để UI hiển thị mã lỗi đúng.

## Work Guidance

- Sửa giới hạn ảnh/thumbnail phải khớp `packages/media/src/protocol.ts` (`LIMITS`).

## Verification

- `pnpm --filter @freeimg/web typecheck`; test tổng qua `pnpm test`.

## Child DOX Index

Không có child doc.
