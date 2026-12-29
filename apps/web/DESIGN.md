# Fimgur Web — Design

Pinned world: `Fimgur-Design-System-v1.md` (v1.0) with canonical DTCG tokens in `packages/design-tokens/`. Mode: Operate. Lucide icons (`lucide-react`), Inter/system sans, English copy, Apple HIG, WCAG 2.2 AA.

## Direction contract

- **THESIS:** A media-first dark-navy workshop for Freenet images where honest retrieval state and direct sharing replace Imgur's engagement chrome and central-server illusions. Refuses fabricated discovery counts, fake rankings, and timer-based "verified" badges.
- **OWN-WORLD:** Midnight navy canvas `#0D1017`, surface `#171C26`, elevated `#222936`, iris `#AA9BFF` on `#18132E`; restrained semantic state colors; 14px media cards, 20px dialogs, 10px controls, 4px grid, 44px targets. Recognizable without content through framed-image glyph, quiet top bar, and tabular metadata.
- **STORY:** The visitor drops an image, watches real preparation → publish → verification progress, gets a copyable link, and can revisit their device's uploads with truthful availability states. Shared links open straight into the viewer with download and contract details.
- **FIRST VIEWPORT:** 64px header (framed-image mark, Explore / Library / Upload, theme toggle), then an uncluttered page with the primary Upload dropzone and the local library grid of real uploads. No hero, no kicker, no promo metrics.
- **FORM:** Ordered list position 1, `seed: none (pinned)` — "Media first: full-color media is the focal point; neutral surfaces and minimal controls."
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Token contract

Never hardcode raw hex in components; consume `--f-*` semantic variables from `@fimgur/design-tokens` (`tokens.css` / `tokensCss`). Theme choice stored locally under `fimgur.theme.v1`; first visit follows `prefers-color-scheme`.
