# docs/freeimg-protocol/

## Purpose

Đặc tả Freeimg Social Protocol v1 triển khai bởi `contracts/social-object` và
`packages/protocol`, cùng quy ước stable URL, phân trang/sharding, mã hoá
riêng tư, discovery index, global public feed và các giới hạn.

## Ownership

- `Freeimg-Protocol-v1.md`: nguồn sự thật về params, state schema, signature,
  merge, caps, sharding, encryption (kể cả private message v2 prekey),
  URL routes, user-vault delegate, view-object (`fimgur.view.v1`, sharded view
  receipt ẩn danh, dedupe 30 phút, bucket `top/popular`) và trạng thái/giới hạn
  triển khai.

## Local Contracts

- Thay đổi wire format/schema/merge/cap/hash wasm phải cập nhật file này cùng
  `contracts/social-object/AGENTS.md` (hoặc `contracts/view-object/AGENTS.md`)
  và `packages/protocol/AGENTS.md`.
- Không ghi kết quả kiểm chứng chưa chạy là PASS.

## Work Guidance

Không có hướng dẫn riêng.

## Verification

Không có check tự động cho markdown; đối chiếu test trong `tests/protocol/`.

## Child DOX Index

Không có child doc.
