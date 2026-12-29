# contracts/media-object

## Purpose

Freenet immutable content contract for FreeMedia v1 objects. One WASM code artifact serves kinds 1..4: shard, manifest, thumbnail, key-envelope.

## Ownership

Owns `contracts/media-object/src/lib.rs`, `contracts/media-object/Cargo.toml`, and the compiled artifact in `packages/contract-artifacts/dist/fimgur-media-object.wasm`.

## Local Contracts

- Instance params are exactly 42 bytes: `FMOB | v1 | kind(1..4) | u32 BE state_len | sha256(state)`.
- `validate_state` checks magic, version, kind, length, cap, and SHA-256 of the exact state.
- `update_state` accepts exactly one state per params. The same valid state is a no-op. Any other state or unknown delta is rejected.
- Caps: shard <= 1 MiB (profile max state 524,320 B), manifest <= 256 KiB + 16, thumbnail <= 32 KiB + 16, envelope <= 512 KiB.
- No host IO and no secret access in the contract. All input is untrusted.
- Changing any byte of the WASM changes its code hash and therefore all object keys. Never silently replace the artifact. Update `packages/media/src/protocol.ts` allowlist and `packages/contract-artifacts/artifacts.json` together with the build.

## Work Guidance

- Build with `pnpm build:contract` (`tools/scripts/contract.sh`). Keep the pinned toolchain and path remap so the WASM stays byte-identical.

## Verification

- `pnpm build:contract` builds the release WASM and checks that `update_state` is exported.
- Compare the artifact hash with the allowlist in `packages/media/src/protocol.ts` and with `packages/contract-artifacts/artifacts.json`.
- Protocol vectors in `tests/media/protocol.test.ts` cover params and state checks.

## Child DOX Index

No child AGENTS.md files.
