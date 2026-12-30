# packages/embed/

## Purpose

`@freeimg/embed` cho website Freenet khác import để tải và hiển thị ảnh public của Freeimg: nhận link/token/reference hoặc link post `#/p/<author>:<postId>`, đọc FreeMedia qua websocket node cùng origin, verify rồi trả blob URL cho `<img src>`. Build ra một file ESM tự chứa `dist/index.js` (inline media + social wasm) kèm `dist/index.d.ts`, import được từ HTML container một file.

## Ownership

- `src/index.ts`: `loadFreeimgImage(input, options)` (input: `#i=<token>`, `#/i/<token>`, `#/p/<author>:<postId>`, raw token, reference object/JSON), `EmbedOptions` (`authorId`, `conversationId`, `epoch`, `wsUrl`, `timeoutMs`, `signal`, `media`/`social` override), trả `FreeimgImage` (`url`, `bytes`, `mime`, `width`, `height`, `size`, `reference`, `revoke()`). Mặc định transport websocket tới `location.host/v1/contract/command` và cache client theo URL/timeout; `#i=` dùng context legacy `fimgur`, post link lấy authorId từ route.
- `vite.config.ts`: build lib ESM `dist/index.js`, plugin inline `.wasm` thành base64 → `Uint8Array` (không asset ngoài).
- `tsconfig.build.json`: emit `dist/index.d.ts` (public types tự chứa, không lộ type nội bộ workspace).
- `README.md`: hướng dẫn dùng cho website Freenet khác.

## Local Contracts

- Không thêm server/CDN: ảnh vẫn đọc từ contract FreeMedia qua node Freenet phía trình duyệt; chỉ ảnh public (private reference bị `decodeShareToken`/`decodeReference` từ chối).
- Chỉ GET trong luồng đọc này; không thêm readback/probe vào luồng upload.
- Không trả lỗi thành ảnh giả: lỗi decode/post thiếu/context lệch (`UNAUTHENTICATED`) ném ra caller.
- Website khác phải nhúng được wasm: build bundle mọi dependency và wasm, không để import ngoài trong `dist/index.js`.
- Giữ định danh wire cũ (`fimgur` context, `fimgur.post.v1`, hash wasm) như root AGENTS quy định.

## Work Guidance

- Sửa API/xử lý: chạy `node --test tests/embed.test.ts` (dùng `MemoryMediaTransport`/`MemorySocialTransport`), `pnpm --filter @freeimg/embed build`, rồi kiểm `dist/index.js` import được.
- Website khác dùng: `import { loadFreeimgImage } from '@freeimg/embed'` (workspace) hoặc copy `dist/index.js`; nhớ `revoke()` khi bỏ ảnh.

## Verification

- `node --test tests/embed.test.ts`; `pnpm --filter @freeimg/embed build`; `node --test tests/share.test.ts`.

## Child DOX Index

Không có child doc.
