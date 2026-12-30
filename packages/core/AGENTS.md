# packages/core/

## Purpose

Logic dùng chung web + CLI cho Freeimg: upload ảnh public qua FreeMedia, mã
hoá/kiểm tra share link legacy `#i=`, và stable URL routes cho Freeimg Social
Protocol.

## Ownership

- `src/index.ts`: `MediaContext`, `FREEIMG_CONTEXT` (`conversationId`/`authorId` =
  `fimgur`, `epoch` 0), `DEFAULT_BASE_URL`, `socialMediaContext` (context
  FreeMedia gắn identity), `encodeShareToken`/`decodeShareToken` (base64url JSON reference,
  chỉ chấp nhận descriptor public), `shareUrl`, `parseShareInput`
  (URL/`#i=`/token), `uploadPublicImage` (prepare → PUT-only upload →
  reference/token, PUT-only không readback GET,
  nhận `context` tuỳ chọn; mặc định `FREEIMG_CONTEXT`), `FreeimgRoute`,
  `postRef`/`collectionRef`, `stableUrl`, `parseFreeimgRoute` cho routes
  `#/p/<author>:<post>`, `#/i/<token>`, `#/u/<identity>`, `#/tag/<tag>`,
  `#/c/<owner>:<collection>`, `#/search?q=`, `#/following`, `#/trending`,
  `imageId` (Imgur-style 7-char base62 ID ổn định từ post/media ID cũ) và
  `randomImageId` (ID ngẫu nhiên cho post mới).

## Local Contracts

- Giữ tương thích ngược `/#i=<token>` và `FREEIMG_CONTEXT` cho upload cũ.
- Từ chối reference private hoặc descriptor không hợp lệ (`MediaError`).
- `uploadPublicImage` là PUT/ack-only (không GET trước/sau PUT); mọi luồng upload web/CLI dùng hàm này nên không chờ verify readback.
- Composite ref dùng `<64 hex owner/author>:<local id>`; ID được validate
  trước khi build/parse URL.
- Không lưu trạng thái toàn cục; mọi thứ inject qua tham số.

## Work Guidance

Không có hướng dẫn riêng.

## Verification

- `node --test tests/share.test.ts`.

## Child DOX Index

Không có child doc.
