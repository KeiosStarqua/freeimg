# FreeMedia v1 — mô hình mối đe dọa và phạm vi bảo vệ (Freeimg)

## Người tấn công và điểm tin cậy

- Đọc/ghi/lưu/thay đổi contract state công khai, chạy peer độc hại, replay sự kiện, cắt/gửi object giả, evict dữ liệu, gửi media dị dạng.
- **Không nằm trong phạm vi bảo mật:** thiết bị/trình duyệt/node Freenet cục bộ, extension độc hại, người nhận cố ý sao chép plaintext sau khi xem ảnh public.
- Ảnh Freeimg là **public**: ai có reference (`#i=<token>`) đều tải và xem được; reference không phải access control.

## Bảo vệ đạt được

| Mối đe dọa | Cơ chế |
| --- | --- |
| Sửa object trên mạng | `ObjectRef` cam kết `code` (blake3 WASM), `params` (42 B: kind/len/SHA-256), `key = blake3(codeHash ‖ params)`. Client xác minh lại key/params/hash/len mỗi lần GET/cache/repair (`verifyObjectState`). |
| Tráo object giữa các ảnh | Descriptor (v1) chứa `mediaId`, `bindingId`, `conversationId`, `authorId`, `epoch`, `manifest ref`; Freeimg kiểm context cố định `fimgur`/`fimgur`/`epoch 0` và chữ ký binding trong reference. |
| Reference private lọt vào link | `encodeShareToken`/`decodeShareToken` từ chối descriptor `mode:'private'`; UI không upload private. |
| Mất shard/corrupt | Reed-Solomon 8+2 (hoặc tối đa min(2,k)); client chỉ coi shard hợp lệ khi verify ref+salt, dựng lại shard thiếu, verify lại exact state trước khi dùng. Ba mất trên 8+2 báo `INSUFFICIENT_SHARDS`. |
| Manifest mất | Báo `MANIFEST_UNAVAILABLE`; chỉ khôi phục khi còn bản exact (cache local/custodian/backup). Không bịa metadata. |
| File nguy hiểm | MIME allowlist PNG/JPEG/GIF/WebP; từ chối SVG/HTML/JS; ảnh raster được decode/encode lại qua canvas (loại EXIF/GPS) trước khi upload; hiển thị qua Blob URL theo MIME đã kiểm; không dùng `innerHTML` cho dữ liệu người dùng. |
| Dev server bị web khác gọi | Bind 127.0.0.1; kiểm Host/Origin/Sec-Fetch-Site; token phiên bắt buộc cho `/media/*`; CSP chặt; không route thực thi lệnh. |
| Cache private bị persist plaintext | `MemoryStore` cho web; `FileStore` chỉ nhận private job/descriptor đã niêm phong vault AES-GCM; object đã lưu là ciphertext. |

## Rò rỉ còn lại (chưa loại bỏ)

- Network thấy kích thước object, số object, thời điểm truy cập và cấu trúc ảnh public (tên, MIME, kích thước, hash, shards).
- Reference trong URL fragment: nếu link bị chia sẻ/lộ, ảnh public đọc được; không có cơ chế thu hồi quyền xem.
- Custodian (nếu dùng) chỉ là claim có chữ ký, không chứng minh dữ liệu thực còn hoặc nằm độc lập vật lý.
- Browser dùng cache trong bộ nhớ; chưa có outbox bền/IndexedDB; reload phải tải lại từ Freenet.
- Blob URL được revoke khi đổi ảnh/unmount; tab crash có thể để lại URL trong bộ nhớ tiến trình.
- Chưa chống được node cục bộ độc hại/extension trình duyệt; chưa kiểm chứng chống DoS hoàn chỉnh trên mạng công khai.
