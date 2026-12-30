# packages/ui/ — Components React dùng lại

## Purpose

`@freeimg/ui` chứa component React dùng lại cho Freeimg, học theo cấu trúc `packages/ui` của Freecord: primitive kiểu shadcn/Radix (`src/components/`) và pattern đặc thù Freeimg (`src/patterns/`) theo `Freeimg-Design-System-v1.md` §4/§6. Theme lấy từ `@freeimg/design-tokens`, không có central server hay asset ngoài.

## Ownership

- `src/components/*.tsx`: primitive (`Button`, `IconButton`, `Input`, `Label`, `Field`, `Card*`, `Progress`, `Badge`, `Alert*`, `Skeleton`, `Separator`, `Dialog*`, `Tooltip*`, `Toast`).
- `src/patterns/*.tsx`: pattern ghép từ primitive (`EmptyState`, `FilterChip`, `UploadDropzone`, `UploadQueueItem`, `MediaCard`, `MediaViewer`, `ShareDialog`, `NetworkStatus`).
- `src/styles/theme.css`: cầu nối token shadcn (`--color-*`) sang `--f-*` của `@freeimg/design-tokens` + toàn bộ class `.fui-*`; file tự chứa để `apps/web` có thể inline bằng `?raw`.
- `src/styles/globals.css`: entry CSS độc lập (`@import "@freeimg/design-tokens/css"` + `./theme.css`).
- `src/lib/utils.ts`: `cn` ghép class name.
- `components.json`: style `radix-nova`, icon `phosphor`, alias `@freeimg/ui/*`.
- `test/ui.test.ts`: kiểm export/file tồn tại, ràng buộc map token và `cn`.

## Local Contracts

- Áp dụng design tokens cho mọi component ở `src/components/` và `src/patterns/`, cũng như `apps/web`: mọi màu/typography (size, weight, line-height, letter-spacing)/spacing/radius/động tác (duration + easing)/z-index đi qua biến `--f-*` của `@freeimg/design-tokens`, không hardcode hex/rgb hay tạo bộ token song song; `test/ui.test.ts` kiểm tra cả `theme.css` và `apps/web/src/styles/app.css` (kể cả không dùng token chưa định nghĩa). Thêm/sửa giá trị trong `packages/design-tokens/tokens/*.json` rồi chạy `pnpm --filter @freeimg/design-tokens build`. Kích thước hình học đặc thù của component (media min-height, card max-width, grid tracks) vẫn là CSS layout, không phải design token.
- Không dùng Tailwind hay CSS module: `apps/web` inline CSS thô vào website container (`?raw` trong `routes/__root.tsx`). Component chỉ dùng class `.fui-*` và `data-*` đã khai báo trong `theme.css`.
- Icon chỉ dùng Phosphor (`@phosphor-icons/react`), theo AGENTS.md gốc; không trộn Lucide/Hugeicons dù Freecord dùng các bộ đó.
- Dialog/Tooltip dùng Radix (`@radix-ui/react-dialog`, `@radix-ui/react-tooltip`) để có focus trap, Esc và khôi phục focus.
- `NetworkStatus` chỉ nhận trạng thái có bằng chứng thực tế từ client; không tự suy luận bằng timer hay quảng cáo độ bền/replication.
- Giữ target cảm ứng ≥ 44px (`--f-target`, kể cả `.fui-button[data-size="sm"]`/`.fui-chip`), `:focus-visible` lấy `--f-focus`, tôn trọng `prefers-reduced-motion`, và không lồng control tương tác trong control khác (MediaCard).
- `apps/web` đã nối: `routes/__root.tsx` inline `@freeimg/ui/theme.css?raw` sau `tokens.css`, và `features/ui/components.tsx` là adapter dùng primitive/pattern của package này.

## Work Guidance

- Thêm component mới: tạo file trong `src/components/` hoặc `src/patterns/`, thêm class `.fui-*` tương ứng vào `src/styles/theme.css`, cập nhật `exports` trong `package.json` và kiểm trong `test/ui.test.ts`.
- Import tương đối kèm đuôi `.tsx` (ESM), alias `@freeimg/ui/*` chỉ dùng khi consumer ngoài package.

## Verification

- `pnpm --filter @freeimg/ui typecheck`
- `pnpm --filter @freeimg/ui test`
- `pnpm install` (lockfile sau khi đổi dependency)

## Child DOX Index

Không có child doc.
