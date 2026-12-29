# tests/media

## Purpose

Tests for the FreeMedia v1 library: protocol vectors, media behaviors, and a local Freenet peer smoke test.

## Ownership

Owns `tests/media/*.test.ts` and `tests/media/peer-smoke.ts`.

## Local Contracts

- Unit tests use `node --test` on `.ts` files directly. No test runner dependency.
- `protocol.test.ts` holds golden vectors (CBOR, RS, params). Changing vectors is a protocol change and needs an ADR in `docs/free-media/`.
- `peer-smoke.ts` needs a local Freenet peer and `fdev` in `.bin/` (see `tools/scripts/setup-linux.sh`).

## Work Guidance

- Add a unit test in `tests/media/` when you change logic in `packages/media/src/`.

## Verification

- `pnpm test` runs `tests/media/*.test.ts` and `tests/*.test.ts`.
- `pnpm test:media` runs only the media unit tests.
- `pnpm test:media:peer` runs the local peer smoke test.

## Child DOX Index

No child AGENTS.md files.
