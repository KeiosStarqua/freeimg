# Freeimg Design System v1.0
**Status:** Proposed · December 2026  
**Tagline:** Share freely. Discover endlessly.  
**Product:** Decentralized image hosting, albums and community discovery powered by Freenet.

## 1. Design principles

- Media first: full-color media is the focal point; neutral surfaces and minimal controls.
- Immediate utility: upload, copy link, view original, download, and discover.
- Progressive disclosure: hide technical contract details in a dedicated network details panel, never hide meaningful availability or failure.
- Local-first responsiveness: render cached previews immediately and expose retrieval status without implying durability.
- Distinct visual identity: midnight navy surfaces and soft iris accent, original framed-image glyph, restrained typography and generous whitespace. Not an exact copy of Imgur.

## 2. Foundations

### Color
Use semantic CSS tokens from the companion CSS. Dark surfaces #0D1017 / #171C26 / #222936, primary text #F4F5FA, secondary #A1A8B9, iris #AA9BFF on #18132E. Light surfaces #F6F7FB / #FFFFFF / #EEF0F6, primary #171B25, secondary #565F70, iris #5944C8 with white on accent.
Use success, warning, error and info for status only; pair with labels or icons. Six decorative accent tokens (`accent-blue`, `accent-violet`, `accent-pink`, `accent-amber`, `accent-cyan`, `accent-green`) may tint Explore topic chips, avatar initials and gradient image placeholders only — never status states. Default to system theme on first visit; set dark for intentional dark preference and store choice locally. Use stronger control border token where a boundary is the only way to identify the control. Never put text directly on unpredictable media without a sufficiently opaque surface.

### Typography
Inter with system sans fallback; self-host fonts or use bundled local fonts; no external font dependency. Monospace only for identifiers, hashes and advanced network details.

| Role | Size | Weight | Line height |
|---|---:|---:|---:|
| Page title | 28–36px | 700 | 1.2 |
| Section title | 22px | 600 | 1.2 |
| Card title | 16px | 600 | 1.4 |
| Body | 16px | 400 | 1.5 |
| Controls | 14px | 500 | 1.4 |
| Metadata | 12–14px | 400 | 1.5 |

### Geometry and motion
4px spacing grid: 4, 8, 12, 16, 20, 24, 32, 40, 48. Radii: 6, 10, 14, 20px and pill. Controls 44px min target; image cards radius 14px, dialogs 20px, controls 10px. Lucide icons 20/24px, 1.75–2px stroke, accessible label for icon-only actions. Motion 120/180/240ms, ease-out; respect reduced motion. Avoid animated loading when static skeletons suffice.

## 3. App shell and responsive layout

- Desktop: 64px header; 1600px max gallery width with 24–32px horizontal padding. Logo, Explore, search (if supported), Upload, Library/Profile menu. No unnecessary permanent side rail.
- Explore: sort (New, Popular only if ranking implemented), topic filters, gallery; optional compact mode. Mobile: 16px outer margin, 12px gaps, bottom navigation Explore, Upload, Library, Profile. Avoid duplicate upload buttons.
- Gallery grid: 1 column on narrow phones if readability requires; 2 from roughly 420px; 3 from 768px; 4 from 1024px; 5 from 1440px; adapt to usable width. Use CSS Grid row-major normal DOM ordering; choose fixed preview aspect ratios or span based on dimensions without visually reordering keyboard focus. Full aspect ratio retained on viewer. Keep image dimensions stable before loading.
- Detail view desktop: media 65–70% and sidebar 30–35%; on mobile stack media, actions and comments. Modal lightbox accessible, keyboard arrows for albums, Esc to exit, restore focus.
- Reading view max 760px; no infinite scroll requirement; offer load more / paginated retrieval with focus preservation.

## 4. Components

| Component | Variants and states |
|---|---|
| Button | Primary iris, secondary elevated, ghost, destructive; default, hover, pressed, focus, disabled, busy |
| IconButton | 44px target; tooltip and accessible label |
| TextField | Search, title, tags, URL; invalid, helper text, disabled |
| FilterChip | Selected / unselected / disabled; not color alone |
| MediaCard | Thumbnail, optional title, type/count overlay, restrained reactions; preview/loading/unavailable/sensitive |
| MediaViewer | Contain image, zoom, fullscreen, download, original filename/dimensions; explicit playback controls for animation if supported |
| AlbumCard | Cover, item count, title; always distinguished from single image |
| UploadDropzone | Drag/drop where supported, file input always available, multi-select, paste if available |
| UploadQueueItem | Thumbnail, file size, status, progress (only measured), retry/remove |
| ShareDialog | Canonical available link, direct image link if supported, copy action, visibility explanation |
| NetworkStatus | Local, Publishing, Verified retrievable, Partial, Unavailable, Unknown |
| ContractDetails | Advanced disclosure: contract ID, content hash, verified bytes, observed retrieval timestamp, replication only when measured |
| EmptyState | Specific reason, one relevant action, no filler |
| Toast | Copy confirmation, completed actions, actionable failure; aria-live, no toast-only errors |
| Comment | Author/display name, text, age, reply, report if supported; moderation and optimistic updates with recovery |
| Dialog | Accessible title, focus trap, escape, focus restoration; destructive confirmation |

### Content hierarchy
Media occupies 70–85% of card area where possible. Do not bake a title into thumbnails. Use max 2 lines of title, author optional, no metrics when unavailable. Single click opens detail; separate buttons for reaction and share (no nested interactive controls). Do not autoplay GIF/video with sound.

## 5. Flows

### Upload
1. Select/drop files, show real size and supported format.
2. Validate inputs; strip metadata only when requested/default explained, use client-side previews.
3. Optional title, alt text, tags, album ordering. Explain public discoverability and link sharing.
4. Prepare data / publish; if sharded, show tracked acknowledgements separately from preparation. Retrying is idempotent where supported.
5. Verify retrieval independently when possible. Once link is known and publication acknowledged, enable copy with precise status. Distinguish verified media from merely prepared or indexed media.
6. Failure: preserve queue and drafts where possible, show retry, and distinguish local failure from partial network publication. Do not promise deletion or irreversible privacy.

### Discovery and search
Index availability depends on actual implementation. Search results include retrieval status; stale search results are not a guaranteed copy. New is chronological where available; popular ranking requires defined observable scoring, not fabricated counts. Cursor-based pagination; preserve position on detail/back.

### Share
Primary CTA Copy link; explicit success state. Link users can actually resolve in their supported client; offer independent content/contract ID copy under advanced details. Do not call a local gateway URL globally reachable. Distinguish public, unlisted by index, and encrypted/private only if protocol actually implements them. Unlisted is not private.

### Viewer
Image, title and actions; keep original/copy/download accessible. For failed media, reserve dimensions, explain whether fetching or unavailable, offer retry. Avoid showing broken image icon alone.

## 6. Freenet-specific UX contract

Status UI must be derived from real client/network evidence, never timers or marketing language.

| State | Meaning | UI |
|---|---|---|
| Local | Only local prepared file/cache known | Local · not yet published |
| Publishing | Actual publish in progress | Progress if measurable; otherwise indeterminate |
| Acknowledged | Publish accepted by observed node/operation | Published · verification pending |
| Verified retrievable | Client fetched and verified expected content at observed time | Available when last checked |
| Partial | Some required parts missing or not verified | Partially available · Retry |
| Unavailable | Retrieval failed in observed attempt | Could not retrieve · Retry |
| Unknown | No reliable observation | Availability unknown |

Report node reachability separately. Never equate a successful fetch with permanent retention, global replication or future recoverability. Do not claim end-to-end encryption, anonymity, deletion or network pinning unless implemented and tested. Keep technical details collapsed by default and provide a copy action for contract IDs. Local state may be cached; canonical data authority is the agreed Freenet protocol, not IndexedDB.

## 7. Accessibility and performance acceptance

- Target WCAG 2.2 AA: normal text contrast 4.5:1, large text 3:1, essential UI boundaries 3:1; visible keyboard focus; semantic buttons, landmarks, headings and labels.
- 44×44px touch target, logical Tab order, image alt text, captions where appropriate, no hover-only actions.
- Respect reduced motion and theme settings; modal focus trap/restore; screen reader announces meaningful upload status, not every byte.
- Thumbnail-first; lazy-load offscreen, decode progressively where supported; aspect-ratio reservations, no unnecessary original requests until viewer opened.
- Cache and retry with bounded concurrency; handle offline app shell and network outage separately. Revoke object URLs when no longer needed. Do not request third-party fonts or analytics by default.
- Test small phones, tablet, desktop, slow/offline node, corrupt/missing parts, partial upload, large albums, keyboard-only and 200% zoom.

## 8. Implementation structure

Recommended TypeScript monorepo layout (adapt to chosen stack):
- packages/design-tokens/src/tokens.ts — canonical source; generate CSS and framework mappings
- packages/design-tokens/dist/tokens.css — generated semantic variables
- packages/ui/src/components/ — primitives and composed UI
- packages/ui/src/patterns/ — media grid, uploads, viewer, network status
- apps/web/src/features/ — actual product behavior and protocol interfaces
- apps/web/src/features/network/ — evidence-to-status mapping
- apps/web/src/routes/ — Explore, Upload, Image, Album, Library, Settings
- apps/storybook/ — visual component catalog and fixtures, if used

Use immutable, semantic names in UI; never hardcode raw hex inside components. CSS variables may map to Tailwind v4 @theme inline if that stack is chosen. Store user theme preference independently of authoritative media contracts. No new backend or protocol guarantees assumed.

## 9. MVP priorities

P0: tokens, theme, shell, gallery, upload flow, image viewer, copy link, reliable availability states, empty/error/loading states.
P1: albums, local collection, tags/search when supported, accessibility and visual regression tests.
P2: reactions/comments/community discovery, moderation controls and richer network diagnostics, contingent on protocol design.

## Validation status
This is a proposed design specification, not an implemented Freeimg UI. Imgur's linked page exposed only a JavaScript requirement in the available web lookup; no current interface audit was performed. The supplied palette was selected independently. Verify full component contrast, interactions and network status mapping in the actual implementation.
