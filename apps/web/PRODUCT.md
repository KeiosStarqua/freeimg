# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People who want to share and view images on Freenet without a central host or CDN. They run a local Freenet node (loopback dev server) or open the Fimgur website container published on Freenet.

## Product Purpose

Upload, verify, view, download, and share public images stored as immutable FreeMedia v1 objects on Freenet. Success means a share link resolves to integrity-verified image bytes with honest availability status.

## Positioning

No central server: images are sharded, Reed-Solomon erasure-encoded, and written to Freenet contracts; the share link carries only a small reference, never image bytes. Integrity is verified on retrieval.

## Operating Context

Two confirmed run modes: `http://127.0.0.1:8789` loopback bridge to a local node, and a single-file website container talking WebSocket to the peer on the same host. Nodes can be offline, slow, or evict objects; no deletion or permanent retention is promised.

## Capabilities and Constraints

- Public uploads only: PNG/JPEG/WebP/GIF re-encoded to WebP (EXIF/GPS stripped), ≤ 20 MiB, ≤ 40 MP, ≤ 16384 px edge; thumbnail ≤ 512 px / 32 KiB.
- Share link uses `#i=<token>`; token is a public FreeMedia reference.
- Local history in localStorage stores only reference token, name, dimensions, timestamp — never image bytes or keys.
- No discovery index, album storage, reactions, or comments backend exists yet; those surfaces must report real unavailability rather than fabricate counts, rankings, or content.
- Availability status derives from observed client/network evidence only; never from timers or marketing language.

## Brand Commitments

- Design System v1 is the binding visual authority: midnight navy surfaces, soft iris accent, Inter with system sans fallback, Phosphor icons, 4px spacing grid, 44px minimum targets.
- UI copy in English. Apple HIG and WCAG 2.2 AA. Dark, light, and system theme with local preference.

## Evidence on Hand

- `Fimgur-Design-System-v1.md` and `Fimgur-Design-Tokens.css` at repo root.
- `packages/design-tokens/` DTCG token source and generated `tokens.css` / `src/tokens.ts`.
- `README.md`, `AGENTS.md`, `apps/web/AGENTS.md`, `packages/core/src/index.ts`.

## Product Principles

- Media first; neutral surfaces and restrained chrome.
- Immediate utility: upload, copy link, view original, download.
- Progressive disclosure of contract details; never hide availability or failure.
- Local-first responsiveness with truthful retrieval status.

## Accessibility & Inclusion

WCAG 2.2 AA target: 4.5:1 normal text, 3:1 large text and UI boundaries, visible keyboard focus, 44×44px targets, semantic landmarks, alt text, modal focus trap and restoration, reduced-motion support.
