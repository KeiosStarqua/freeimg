# Freeimg Web — Design

Pinned world: `Freeimg-Design-System-v1.md` (v1.0) with canonical DTCG tokens in `packages/design-tokens/`. Mode: Operate. Phosphor icons (`@phosphor-icons/react`), Inter/system sans, English copy, Apple HIG, WCAG 2.2 AA.

## Direction contract

- **THESIS:** A media-first dark-navy workshop for Freenet images where signed social contracts and honest retrieval state replace central-server illusions. Refuses fabricated discovery counts, fake rankings, and timer-based "verified" badges.
- **OWN-WORLD:** Midnight navy canvas `#0D1017`, surface `#171C26`, elevated `#222936`, iris `#AA9BFF` on `#18132E`; restrained semantic state colors; 14px media cards, 20px dialogs, 10px controls, 4px grid, 44px targets. Recognizable without content through framed-image glyph, quiet top bar, and tabular metadata.
- **STORY:** The visitor lands on Explore, can upload immediately with a temporary guest key, or create a one-click encrypted identity saved in the vault delegate with a recovery key; then upload images that become signed posts, explore verified discovery indexes, profile with banner/avatar, comment/vote/bookmark/collect, message with forward-secret prekeys, and moderate with truthful contract evidence.
- **FIRST VIEWPORT:** 64px full-width top bar (brand mark + wordmark, `/` live search, Upload button, active upload chip when publishing, notifications, messages, avatar/settings), 264px left rail grouped Browse / Your space / Inbox / Trust, Topics, identity footer card (avatar/status), then page title, subtitle, controls, and a responsive verified gallery or honest empty state.
- **FORM:** Ordered list position 1, `seed: none (pinned)` — "Media first: full-color media is the focal point; neutral surfaces and minimal controls."
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Layout & surfaces

- Shell: sticky 64px canvas header with border-bottom; sticky 264px canvas sidebar with grouped 44px nav links (iris-tint full-radius active state) and bottom identity card; main max 1600px, 24–32px padding. Mobile ≤960px: sidebar hidden, bottom 4-item nav (Explore/Upload/Uploads/Settings), mobile search icon, safe-area padding.
- Gallery: Explore is the lead surface — compact header (title 36px desktop, segmented Latest/Top/Popular pill + pill Refresh, icon-only under 640px), chromatic topic chip rail (accent tokens, horizontally scrollable on mobile, wraps on desktop), 4-card lead row (16:10 media; 2×2 from 700px, 4 across from 1280px, horizontal snap shelf below) then a 1–5 column masonry preserving clamped real media aspect ratio; hairline-bordered 14px frames lift with soft shadow and 1.04 image scale on hover. Other galleries keep 1/2/3/4/5 columns (420/768/1150/1500px) with 4:3 frames; gradient placeholders use deterministic accent pairs while loading, avatars use accent-tinted initials, skeletons match the masonry.
- Page pattern: title 28px tactical bold (Explore 36px desktop), secondary subtitle max 68ch, row actions (Refresh), toolbar with segmented sort + topic chips. No eyebrow/kicker labels.
- Header atmosphere: a soft, non-blurred radial accent wash sits behind the Explore header (brand + pink at low mix), clipped to the page column.
- Post detail: 2-column desktop — media column (~65%) with comments below the media; right rail (320–400px) with author/follow, title, description, tags, vote/action controls and tally. Media is full-bleed inside its card; mobile stacks media → info → comments.
- Profile: banner cover (140–220px) + avatar (96px) + identity text/actions; posts grid with verified count; activity log in disclosure.
- Messages: two-pane inbox (conversation list 240–300px + thread) with left/right bubbles, encrypted outbox sent copies, composer with hint; mobile stacks.
- Auth/onboarding: centered max 640–720px card with icon tile, one-click create that auto-unlocks on this device (device slot in the vault envelope; recovery key is backup behind a secondary "Use a recovery key" disclosure), recovery-key save card, minimal fields; profile editing and vault/device details are disclosures.
- Settings: max ~1048px two-column layout — sticky section nav (horizontal chip rail ≤1100px) and a max 760px content column; Identity, Discovery publishers and Appearance visible; Advanced group holds collapsed Release registry, Storage & network and Source code. Locked recovery form is a rare fallback; auto-unlock copy stays truthful.
- Upload: max 960px two-pane uploader card — left iris-tinted drop surface (authored photo-stack mark, Choose images, paste hint, Imgur link field with inline validation) and right Post details form (Title, Tags, Public/Unlisted choice cards, Description and content warning in a disclosure, metadata facts); optional status line, queue card, share card (status, preview, Copy link primary, network details) and a How uploads work disclosure below. Queue lives in memory across routes; uploads show progress in the header chip.
- Forms: visible label above 44px control, helper hint, segmented controls and choice cards for visibility, destructive confirms via Dialog, Toast fixed bottom-right (mobile above nav).
- Motion: 120–240ms ease-out state transitions only; reduced motion disables animations; hover/press feedback on controls; no orchestrated page load.

## Token contract

Never hardcode raw hex in components; consume `--f-*` semantic variables from `@freeimg/design-tokens` (`tokens.css` / `tokensCss`). Discovery adds six decorative accent tokens (`accentBlue`, `accentViolet`, `accentPink`, `accentAmber`, `accentCyan`, `accentGreen`) for topic chips, gradient placeholders and avatar accents only — status states keep `success`/`warning`/`error`/`info`. Theme choice stored locally under `freeimg.theme.v1`; first visit follows `prefers-color-scheme`. UI primitives come through `@freeimg/ui` adapter (`src/features/ui/components.tsx`), Phosphor icons only, focus ring 2px token `--f-focus` with 2px offset.
