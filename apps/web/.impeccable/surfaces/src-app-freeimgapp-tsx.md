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
- **OWN-WORLD:** Midnight navy canvas, surface, and elevated steps with the soft iris accent; 14px media cards, 10px controls, 44px targets, Inter/system sans, Phosphor icons. Recognizable by the lavender image mark, quiet top bar, and flat gallery cards.
- **STORY:** The visitor lands on Explore, sees posts from their discovery publishers (or an honest empty state), can search/follow/open profiles, unlock or create an encrypted identity vault, upload an image as a signed post, and interact through contract-backed comments, votes, bookmarks, notifications and messages; every network/availability label comes from observed evidence.
- **FIRST VIEWPORT:** 64px full-width top bar (brand, live search, Upload button, notifications/messages, avatar/settings), 264px left rail (Explore active, Trending, Following, Bookmarks, My uploads, Collections, Notifications, Messages, Moderation, topics, identity status footer), then Explore title, topic chips, refresh control and a four-column gallery of verified posts or an honest empty state.
- **FORM:** Operate workspace, ordered-list position 1, `seed: none (pinned)` — pinned to Freeimg Design System v1 (midnight navy, iris, media first).
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
