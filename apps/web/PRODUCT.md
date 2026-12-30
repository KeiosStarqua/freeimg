# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People who want to share and view images on Freenet without a central host or CDN. They run a local Freenet node (loopback dev server) or open the Freeimg website container published on Freenet.

## Product Purpose

Upload, verify, view, download, and share public images stored as immutable FreeMedia v1 objects on Freenet, and publish/search/interact with them through Freeimg Social Protocol v1 contracts: signed identities, posts, comments, votes, collections/bookmarks, follows, notifications, private messages, moderation and release registry. Success means a share link resolves to a verified post/image and truthful availability, and every social action is a signed contract record the user can inspect.

## Positioning

No central server: images are sharded, Reed-Solomon erasure-encoded, and written to Freenet contracts; social state lives in signed Freenet contracts sharded by params; the encrypted identity vault lives in a per-website Freenet user-vault delegate (dev falls back to localStorage). Discovery indexes are contract states published by identities, not a central ranking service.

## Operating Context

Two confirmed run modes: `http://127.0.0.1:8789` loopback bridge to a local node, and a single-file website container talking WebSocket to the peer on the same host. Nodes can be offline, slow, or evict objects; no deletion or permanent retention is promised, including for published social state (tombstones hide, they do not erase copies).

## Capabilities and Constraints

- Public uploads only: PNG/JPEG/WebP/GIF re-encoded to WebP (EXIF/GPS stripped), ≤ 20 MiB, ≤ 40 MP, ≤ 16384 px edge; thumbnail ≤ 512 px / 32 KiB; media context bound to the author identity.
- Identity is an Ed25519 keypair encrypted in the browser (PBKDF2-SHA256 310k + AES-256-GCM) and persisted in the user-vault delegate. One click creates an identity and stores the vault encrypted with its recovery key; the recovery key unlocks/restores it, while older passphrase vaults still unlock. Before saving, uploads can sign with an in-memory temporary guest key; saving reuses that key so early uploads belong to the identity. Device keys are granted/revoked on the identity contract by epoch. Profile supports avatar and banner FreeMedia uploads (reference ≤ 4096 B) and removal.
- Posts store FreeMedia references, tags, visibility (public/unlisted), content warning, revision-merge updates and tombstones; public posts update latest/tag discovery indexes. Uploads auto-publish and keep running across route changes in the session with a header progress chip. Journal entries record post/comment/collection activity.
- Comments support replies, edits, tombstones and image attachments; votes are signed per voter and tally only from read shards; follow/mute/block edges cover users and tags; bookmarks are an encrypted private collection.
- Notifications, encrypted private inbox (forward-secret X25519 prekeys with legacy static-ECDH fallback, AES-256-GCM; local prekey store and encrypted sent outbox), moderation labels/reports/filters and release registry are reachable from the UI; private payloads stay ciphertext in contracts.
- Discovery needs no central daemon: feeds aggregate discovery indexes of own/followed/configured publishers and verify each post contract before showing it. An optional `apps/indexer` publisher can rank latest/trending/top plus tag/search buckets; the web reads those indexes when configured and otherwise falls back to latest-local sorting. Missing indexes show honest empty states; numbers come only from verified records.
- Local history in localStorage stores reference token, name, dimensions, timestamp and optional post ref; never image bytes, seeds or passphrases. Sent private messages are cached in a locally encrypted outbox keyed by the identity key.

## Brand Commitments

- Design System v1 is the binding visual authority: midnight navy surfaces, soft iris accent, Inter with system sans fallback, Phosphor icons, 4px spacing grid, 44px minimum targets.
- UI copy in English. Apple HIG and WCAG 2.2 AA. Dark, light, and system theme with local preference.

## Evidence on Hand

- `Freeimg-Design-System-v1.md` and `Freeimg-Design-Tokens.css` at repo root.
- `packages/design-tokens/` DTCG token source and generated `tokens.css` / `src/tokens.ts`.
- `README.md`, `AGENTS.md`, `apps/web/AGENTS.md`, `packages/core/src/index.ts`, `packages/protocol/`, `docs/freeimg-protocol/Freeimg-Protocol-v1.md`.

## Product Principles

- Media first; neutral surfaces and restrained chrome.
- Immediate utility: upload, copy link, view original, download, post/comment/vote.
- Progressive disclosure of contract details and identity/vault actions; never hide availability, moderation or failure.
- Local-first responsiveness with truthful retrieval/signature status and honest empty states for discovery.

## Accessibility & Inclusion

WCAG 2.2 AA target: 4.5:1 normal text, 3:1 large text and UI boundaries, visible keyboard focus, 44×44px targets, semantic landmarks, alt text, modal focus trap and restoration, reduced-motion support.
