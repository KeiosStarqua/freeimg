# FreeMedia v1 — mô hình mối đe dọa và phạm vi bảo vệ

## Người tấn công và điểm tin cậy

- Đọc/ghi/lưu/thay đổi contract state công khai, chạy peer độc hại, replay sự kiện, cắt/gửi object giả, evict dữ liệu, flood offer/quota, gửi media dị dạng, hoặc là thành viên cũ đã bị gỡ.
- **Không nằm trong phạm vi bảo mật:** thiết bị/trình duyệt/nút approve hợp lệ, extension độc hại, node Freenet cục bộ, người nhận cố ý sao chép plaintext sau khi giải mã. Khóa gửi cho thành viên hợp lệ có thể bị lộ nếu thiết bị họ bị chiếm.
- Không hứa chống lưu trữ vĩnh viễn, xóa toàn mạng, ẩn danh, ẩn metadata traffic hoặc revoke tức thì với client offline.

## Bảo vệ đạt được

| Mối đe dọa | Cơ chế |
| --- | --- |
| Sửa object trên mạng | `ObjectRef` cam kết `code` (blake3 WASM), `params` (42 B: kind/len/SHA-256), `key = blake3(codeHash ‖ params)`. Client xác minh lại key/params/hash/len mỗi lần GET/cache/repair (`verifyObjectState`). |
| Tráo object giữa hội thoại/tin nhắn | Descriptor (v1) chứa `mediaId`, `bindingId`, `conversationId`, `authorId`, `epoch`, `manifest ref`; `checkDescriptorContext` kiểm tra trước khi fetch. Private/DM descriptor nằm trong row đã ký+mã hóa. |
| Lộ nội dung/metadata riêng | Private: AES-256-GCM cho từng shard (index toàn cục), manifest, thumbnail; AAD khóa protocol/v/mediaId/bindingId/conversation/author/epoch/kind/index/plaintextLen; DEK ngẫu nhiên 32 B mỗi job, HKDF tách domain; snapshot/object state không chứa tên tệp, MIME, kích thước gốc, hash gốc, thumbnail hay DEK. Test `T05/T30` kiểm tra state thô; `peer-native` kiểm tra raw contract row. |
| Thay thế người gửi/khóa | Row của Freecord ký Ed25519 bởi khóa tác giả đầy đủ; private row mã hóa epoch key; DM pairwise X25519. `authorId`/`conversationId` lấy từ row đã ký khi tải. |
| Mất shard/corrupt | Reed-Solomon 8+2 (hoặc tối đa min(2,k)); client chỉ coi shard hợp lệ khi verify ref+salt, dựng lại shard thiếu, verify lại exact state trước khi giải mã/dùng. Ba mất trên 8+2 báo `INSUFFICIENT_SHARDS`. |
| Manifest mất | Báo `MANIFEST_UNAVAILABLE`; chỉ khôi phục khi còn bản exact (cache local/custodian/backup). Không bịa metadata. |
| Offer/quota độc hại | Offer phải có chữ ký Ed25519; kiểm id/times/object count/refs/code allowlist; quota và `maxBytes`; reject trùng/conflict/expired; giới hạn kích thước object, fetch bounded. |
| Cache private bị persist plaintext | `MemoryStore` không persist; `FileStore` persistent chỉ nhận private job/descriptor đã niêm phong vault AES-GCM, nhắc `KEY_UNAVAILABLE` nếu thiếu vault; object đã lưu là ciphertext. |
| File nguy hiểm | MIME allowlist, từ chối SVG/HTML/JS, tên tệp ≤255 byte (browser kiểm tra control chars); ảnh raster được decode/encode lại qua canvas (loại metadata EXIF) trước khi upload; hiển thị qua Blob URL theo MIME đã kiểm; không dùng innerHTML cho tên tệp. |

## Rò rỉ còn lại (chưa loại bỏ)

- Network thấy kích thước object, số object, thời điểm truy cập và quan hệ ciphertext khi đó là public message.
- Metadata public (room public): mode public cố ý để lộ tên, MIME, kích thước, hash, shard và refs.
- Receipt custodian là claim có chữ ký, không chứng minh dữ liệu thực còn hoặc nằm độc lập vật lý.
- Browser hiện dùng cache trong bộ nhớ; chưa có outbox bền/IndexedDB mã hóa; reload mất trạng thái tải lại (không làm lộ plaintext).
- Client không tự dọn Blob URL nếu tab crash; revoke xảy ra khi đổi community/boot và sau khi thay URL trong phiên.
- Khóa tĩnh pairwise/epoch hiện có: không có forward secrecy; lộ khóa dài hạn có thể giải mã lưu trữ cũ. Không có ratchet/MLS.
- Chưa chống được peer cục bộ độc hại đọc prompt/bộ nhớ tiến trình hoặc extension trình duyệt.
- Chưa kiểm chứng chống DoS hoàn chỉnh trên mạng công khai; quota/probe/repair budget chỉ thực thi cục bộ.
