# packages/design-tokens/ — DTCG design tokens và sinh code

## Purpose

`@freeimg/design-tokens` giữ nguồn sự thật design system Freeimg dưới dạng JSON DTCG trong `tokens/` (theo mô hình `@freecord/design-tokens`), compile/validate rồi sinh `src/tokens.ts` và `tokens.css`. Nguồn màu/typography/geometry lấy từ `Freeimg-Design-System-v1.md` và `Freeimg-Design-Tokens.css` ở root.

## Ownership

- `tokens/config.json`: metadata theme (`defaultTheme`, `themeNames`, `themeColorSchemes`).
- `tokens/*.json`: `typography`, `spacing`, `radii`, `effects`, `motion`, `layout`, `zIndex`; `tokens/themes/dark.json`, `light.json` chứa 22 semantic color token (gồm 6 accent màu cho topic/chromatic placeholder) cùng tập key theo cùng thứ tự.
- `src/dtcg.ts`: compiler DTCG (alias đệ quy, kiểu dữ liệu, kiểm tra shape theme); copy/adapt từ Freecord.
- `src/ts.ts`: `designTokensFromCompiled`, `renderTokensTs`, `EXPORT_GROUP_ORDER`.
- `src/css.ts`: `renderTokensCss(tokens)` sinh biến `--f-*` (gồm `--f-leading-*`, `--f-tracking-*`, `--f-duration-*`, `--f-ease-*`, `--f-hairline`, `--f-z-*`) + theme selector + `prefers-color-scheme` + `prefers-reduced-motion` + focus/base rules.
- `src/tokens.ts`, `tokens.css`: output sinh tự động, không sửa tay.
- `src/index.ts`: public exports (`designTokens`, `themeColors`, `tokensCss`, renderers).
- `scripts/build.ts`: compile JSON rồi ghi 2 output; `--check` fail nếu output lệch.
- `test/tokens.test.ts`: kiểm theme shape, khớp output đã commit với JSON nguồn, nội dung CSS và compiler DTCG.

## Local Contracts

- Mọi thay đổi design system sửa JSON trong `tokens/` trước, rồi chạy `pnpm --filter @freeimg/design-tokens build` và commit cả `src/tokens.ts` + `tokens.css`.
- Dùng `$type`/`$value` DTCG; type chuẩn: `color` (hex), `dimension`/`duration` (`{ value, unit }`), `fontFamily`, `fontWeight`, `number`; custom `css` cho biểu thức CSS (`overlay`, `shadow*`, `easing`).
- Theme files chỉ chứa color token, cùng tập key theo cùng thứ tự; effects (overlay/shadow) nằm ở `tokens/effects.json` để giữ nguyên ràng buộc theme-shape của Freecord.
- CSS theme mặc định là `dark`; `:root, [data-theme="dark"]` và `[data-theme="light"]` cho lựa chọn rõ ràng, `@media (prefers-color-scheme: light) :root:not([data-theme])` cho lượt truy cập đầu tiên.
- Giữ tiền tố `--f-` và output deterministic (đọc file sort theo tên); đổi generator phải regenerate toàn bộ output.

## Work Guidance

- Thêm group export mới: cập nhật `EXPORT_GROUP_ORDER` trong `src/ts.ts`, `PRIMITIVE_GROUPS` trong `src/css.ts` nếu group sinh biến CSS, và file JSON tương ứng.
- Typography dùng `lineHeights` (`none`, `tight`, `snug`, `normal`) và `letterSpacing` (`--f-tracking-*`); motion có thêm duration `spin`/`indeterminate`/`pulse` và easing `out`/`inOut`/`linear`; layout có `hairline` (1px); zIndex có `base`.
- Chưa đụng `apps/web/src/styles/app.css`; việc nối UI là bước riêng.

## Verification

- `pnpm --filter @freeimg/design-tokens build`
- `pnpm --filter @freeimg/design-tokens build:check`
- `pnpm --filter @freeimg/design-tokens test`

## Child DOX Index

Không có child doc.
