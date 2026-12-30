---
version: 1
slug: "src-app-freeimgapp-tsx"
primary_target: "src/app/FreeimgApp.tsx"
related_targets: []
---

# Surface: Freeimg Web UI

- Scope: complete Design System v1 implementation across upload, viewer, library, explore, album, settings surfaces, updated to the supplied desktop Explore design.
- Mode: Operate
- Audience: people sharing and viewing public Freenet images via loopback node or Freenet website container.
- Job: upload, verify, share, view, download images with truthful availability evidence.
- Proof: real FreeMedia prepare/publish/verify/thumbnail/download results and verified social contract reads/writes; no fabricated counts or rankings.
- Constraints: discovery aggregates signed discovery indexes from followed/configured publishers (no central indexer daemon); vote tallies load only from vote shards; moderation applies only from configured providers. English copy, Phosphor icons, WCAG 2.2 AA, Apple HIG, single-file website build.
- Direction: see below and apps/web/DESIGN.md.
- Open decisions: central indexer daemon, per-publisher search index tuning and forward-secret private messaging remain future work.

## Direction contract

- **THESIS:** A calm, media-first workspace: a persistent topic rail and compact top bar frame a quiet four-column gallery on midnight navy, while honest availability states replace invented social metrics.
- **OWN-WORLD:** Midnight navy canvas, surface, and elevated steps with iris brand light and six discovery accent hues (blue, violet, pink, amber, cyan, green) used only for topic chips, avatar initials and gradient placeholders; hairline-bordered 14px media frames, pill segmented sort, 44px targets, Inter/system sans, Phosphor icons.
- **STORY:** The visitor lands on Explore, sees verified posts as a lead row plus masonry gallery (or honest loading/empty states), searches or follows tags, opens posts, creates or unlocks an encrypted identity vault, uploads an image as a signed post, and interacts through contract-backed comments, votes, bookmarks, notifications and messages; every network/availability label comes from observed evidence.
- **FIRST VIEWPORT:** 64px full-width top bar (brand, live search, Upload button, notifications/messages, avatar/settings), 264px left rail (Explore active, Trending, Following, Bookmarks, My uploads, Collections, Notifications, Messages, Moderation, topics, Source code, identity status footer), then compact Explore title + pill sort/refresh row, a chromatic topic chip rail, a four-card lead row and the upper edge of the masonry gallery of verified posts, thumbnails loading in parallel from a 12-connection media pool.
- **FORM:** Operate workspace, ordered-list position 1, `seed: none (pinned)` — pinned to Freeimg Design System v1 (midnight navy, iris, media first).
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
