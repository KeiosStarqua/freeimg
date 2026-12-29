---
version: 1
slug: "src-app-fimgurapp-tsx"
primary_target: "src/app/FimgurApp.tsx"
related_targets: []
---

# Surface: Fimgur Web UI

- Scope: complete Design System v1 implementation across upload, viewer, library, explore, album, settings surfaces, updated to the supplied desktop Explore design.
- Mode: Operate
- Audience: people sharing and viewing public Freenet images via loopback node or Freenet website container.
- Job: upload, verify, share, view, download images with truthful availability evidence.
- Proof: real FreeMedia prepare/publish/verify/thumbnail/download results; no fabricated counts or rankings.
- Constraints: no central index, albums backend, reactions or comments backend; UI surfaces report real unavailability. English copy, Phosphor icons, WCAG 2.2 AA, Apple HIG, single-file website build.
- Direction: see below and apps/web/DESIGN.md.
- Open decisions: P2 community features stay offline until protocol/backend exists.

## Direction contract

- **THESIS:** A calm, media-first workspace: a persistent topic rail and compact top bar frame a quiet four-column gallery on midnight navy, while honest availability states replace invented social metrics.
- **OWN-WORLD:** Midnight navy canvas, surface, and elevated steps with the soft iris accent; 14px media cards, 10px controls, 44px targets, Inter/system sans, Phosphor icons. Recognizable by the lavender image mark, quiet top bar, and flat gallery cards.
- **STORY:** The visitor lands on Explore, sees their real local uploads in the gallery and truthful unavailability for index-backed search/topics, then uploads or opens an image; any network label comes only from observed evidence.
- **FIRST VIEWPORT:** 64px full-width top bar (brand, disabled search, Upload button, notifications, account/settings), 264px left rail (Explore active, My uploads, unavailable discovery links and topics, status footer), then Explore title, topic chips, view/sort controls, and a four-column gallery of real uploads or an honest empty state.
- **FORM:** Operate workspace, ordered-list position 1, `seed: none (pinned)` — pinned to Fimgur Design System v1 (midnight navy, iris, media first).
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
