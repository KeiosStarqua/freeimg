# packages/core/

## Purpose

Logic dùng chung web + CLI cho Fimgur: upload ảnh public qua FreeMedia và mã hoá/kiểm tra link chia sẻ.

## Ownership

- `src/index.ts`: `FIMGUR_CONTEXT` (`conversationId`/`authorId` = `fimgur`, `epoch` 0), `DEFAULT_BASE_URL`, `encodeShareToken`/`decodeShareToken` (base64url JSON reference, chỉ chấp nhận descriptor public), `shareUrl`, `parseShareInput` (URL/`#i=`/token), `uploadPublicImage` (prepare → upload → reference/token).

## Local Contracts

- Từ chối reference private hoặc descriptor không hợp lệ (`MediaError`).
- Không lưu trạng thái toàn cục; mọi thứ inject qua tham số.

## Work Guidance

Không có hướng dẫn riêng.

## Verification

- `node --test tests/share.test.ts`.

## Child DOX Index

Không có child doc.
