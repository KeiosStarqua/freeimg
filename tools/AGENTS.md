# tools

## Purpose

Repo tooling: contract build and local tool setup scripts, the local Freenet peer lab, and the dev server.

## Ownership

Owns `tools/scripts/`, `tools/lab/`, and `tools/dev-server/`.

## Local Contracts

- `tools/scripts/contract.sh` builds the contract WASM and copies it into `packages/contract-artifacts/dist/`. Keep the pinned toolchain and the path remap.
- `tools/scripts/setup-linux.sh` downloads pinned `freenet` and `fdev` binaries into `.bin/` with hash checks. No sudo and no system changes.
- `tools/lab/peer.ts` starts isolated local peers for tests.

## Work Guidance

- Scripts must stay non-interactive and must not require sudo.
- `.bin/` and `target/` are gitignored.

## Verification

- `pnpm build:contract` checks the contract build.
- `pnpm test:media:peer` uses the peer lab.

## Child DOX Index

No child AGENTS.md files.
