# packages/media

## Purpose

`@fimgur/media` is the FreeMedia v1 client library. It prepares, encrypts, splits, uploads, downloads, repairs, and custodies media objects on Freenet.

## Ownership

Owns `packages/media/src/*.ts` and `packages/media/package.json`. Sibling `packages/contract-artifacts` publishes the WASM artifact and `artifacts.json`.

## Local Contracts

- Module layout: `cbor.ts` (deterministic CBOR subset), `protocol.ts` (params, `ObjectRef`, descriptor, code hash allowlist), `crypto.ts` (AES-256-GCM + HKDF via `@noble/*`), `rs.ts` (Reed-Solomon GF(2^8), profile `fm-rs-gf256-v1`), `manifest.ts`, `reference.ts`, `prepare.ts`, `transport.ts` (Memory + Freenet transports), `store.ts` / `store-file.ts`, `media.ts` (`FreeMedia`), `custodian.ts`, `freenet.ts` (websocket).
- Every read verifies key, params, hash, and length before use (`verifyObjectState`). Transport does GET before PUT.
- Private mode encrypts every shard, the manifest, and the thumbnail. Snapshot and raw object state contain no plaintext metadata and no DEK.
- `FileStore` persists only sealed private job/descriptor data. Never cache private plaintext on disk.
- Export new public surface through `index.ts` and `package.json` exports.
- Follow the spec in `docs/free-media/FreeMedia-Protocol-Spec-v1.md` and the decisions in `docs/free-media/adr-0001.md`. Record protocol changes in an ADR and update fixtures together.

## Work Guidance

- Sources use Node's own TypeScript support (`node --test` on `.ts` files). Keep imports with `.ts` extensions.
- Use the existing `@noble/*` dependencies. Do not add a new crypto library without a clear reason.

## Verification

- `pnpm test:media` runs the media unit tests in `tests/media/*.test.ts`.
- `pnpm test:media:peer` runs the local peer smoke test.

## Child DOX Index

No child AGENTS.md files.
