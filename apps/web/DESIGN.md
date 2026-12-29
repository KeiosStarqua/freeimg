# Fimgur Web — Design

Pinned world: `Fimgur-Design-System-v1.md` (v1.0) with canonical DTCG tokens in `packages/design-tokens/`. Mode: Operate. Phosphor icons (`@phosphor-icons/react`, `lucide-react` removed), Inter/system sans, English copy, Apple HIG, WCAG 2.2 AA.

## Direction contract

- **THESIS:** A media-first dark-navy workshop for Freenet images where signed social contracts and honest retrieval state replace central-server illusions. Refuses fabricated discovery counts, fake rankings, and timer-based "verified" badges.
- **OWN-WORLD:** Midnight navy canvas `#0D1017`, surface `#171C26`, elevated `#222936`, iris `#AA9BFF` on `#18132E`; restrained semantic state colors; 14px media cards, 20px dialogs, 10px controls, 4px grid, 44px targets. Recognizable without content through framed-image glyph, quiet top bar, and tabular metadata.
- **STORY:** The visitor lands on a working uploader with a temporary guest identity, picks an image and watches real preparation → publish → post → verification progress with no setup, gets a stable post link, and can optionally save a recovery-key identity in Settings, explore signed discovery indexes, comment, vote, bookmark, follow, message and report with truthful contract evidence.
- **FIRST VIEWPORT:** 64px full-width top bar (lavender image mark + fimgur wordmark, live search, Upload, notifications, messages, avatar/settings), 264px left rail (Explore active, Trending, Following, Bookmarks, My uploads, Collections, Notifications, Messages, Moderation, topic tags, identity status footer), then Explore title, topic chips, refresh control, and a four-column gallery of verified posts or an honest empty state.
- **FORM:** Ordered list position 1, `seed: none (pinned)` — "Media first: full-color media is the focal point; neutral surfaces and minimal controls."
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Token contract

Never hardcode raw hex in components; consume `--f-*` semantic variables from `@fimgur/design-tokens` (`tokens.css` / `tokensCss`). Theme choice stored locally under `fimgur.theme.v1`; first visit follows `prefers-color-scheme`.
