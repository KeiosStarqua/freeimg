# DOX framework

- DOX is highly performant AGENTS.md hierarchy installed here
- Agent must follow DOX instructions across any edits

## Core Contract

- AGENTS.md files are binding work contracts for their subtrees
- Work products, source materials, instructions, records, assets, and durable docs must stay understandable from the nearest applicable AGENTS.md plus every parent AGENTS.md above it

## Read Before Editing

1. Read the root AGENTS.md
2. Identify every file or folder you expect to touch
3. Walk from the repository root to each target path
4. Read every AGENTS.md found along each route
5. If a parent AGENTS.md lists a child AGENTS.md whose scope contains the path, read that child and continue from there
6. Use the nearest AGENTS.md as the local contract and parent docs for repo-wide rules
7. If docs conflict, the closer doc controls local work details, but no child doc may weaken DOX

Do not rely on memory. Re-read the applicable DOX chain in the current session before editing.

## Update After Editing

Every meaningful change requires a DOX pass before the task is done.

Update the closest owning AGENTS.md when a change affects:

- purpose, scope, ownership, or responsibilities
- durable structure, contracts, workflows, or operating rules
- required inputs, outputs, permissions, constraints, side effects, or artifacts
- user preferences about behavior, communication, process, organization, or quality
- AGENTS.md creation, deletion, move, rename, or index contents

Update parent docs when parent-level structure, ownership, workflow, or child index changes. Update child docs when parent changes alter local rules. Remove stale or contradictory text immediately. Small edits that do not change behavior or contracts may leave docs unchanged, but the DOX pass still must happen.

## Hierarchy

- Root AGENTS.md is the DOX rail: project-wide instructions, global preferences, durable workflow rules, and the top-level Child DOX Index
- Child AGENTS.md files own domain-specific instructions and their own Child DOX Index
- Each parent explains what its direct children cover and what stays owned by the parent
- The closer a doc is to the work, the more specific and practical it must be

## Child Doc Shape

- Create a child AGENTS.md when a folder becomes a durable boundary with its own purpose, rules, responsibilities, workflow, materials, or quality standards
- Work Guidance must reflect the current standards of the project or user instructions; if there are no specific standards or instructions yet, leave it empty
- Verification must reflect an existing check; if no verification framework exists yet, leave it empty and update it when one exists

Default section order:
- Purpose
- Ownership
- Local Contracts
- Work Guidance
- Verification
- Child DOX Index

## Style

- Keep docs concise, current, and operational
- Document stable contracts, not diary entries
- Put broad rules in parent docs and concrete details in child docs
- Prefer direct bullets with explicit names
- Do not duplicate rules across many files unless each scope needs a local version
- Delete stale notes instead of explaining history
- Trim obvious statements, repeated rules, misplaced detail, and warnings for risks that no longer exist

## Closeout

1. Re-check changed paths against the DOX chain
2. Update nearest owning docs and any affected parents or children
3. Refresh every affected Child DOX Index
4. Remove stale or contradictory text
5. Run existing verification when relevant
6. Report any docs intentionally left unchanged and why

## User Preferences

When the user requests a durable behavior change, record it here or in the relevant child AGENTS.md

### Project

- freeimg is an image-hosting service, similar to Imgur, that runs on Freenet.
- The service stores images through the FreeMedia v1 protocol on Freenet contracts. It has no central server or cloud host.
- Stack: pnpm workspace (Node >= 22.12) + Cargo workspace (Rust 1.101.0, wasm32 target). FreeMedia contract lives in `contracts/media-object` (client `packages/media`); Freeimg Social Protocol contract lives in `contracts/social-object` (SDK `packages/protocol`).
- Sources of truth for the protocol: `docs/free-media/FreeMedia-Protocol-Spec-v1.md`, `docs/free-media/adr-0001.md` và `docs/freeimg-protocol/Freeimg-Protocol-v1.md`.
- Wire compatibility: chuỗi protocol/crypto (`fimgur.*`, `Fimgur/v*`), media context (`fimgur`), tên crate Rust (`fimgur-*`/`fimgur_*`), hash WASM và website key/contract live (`fimgur`, `CJ36vAjzmxZ4L1NhLQBaT81jaPmjG1bXuaZATQvnNRbU`) cố ý giữ định danh cũ để không phá dữ liệu đã publish; không đổi chúng khi rename branding. Artifact dist dùng `freeimg-*.wasm` (cùng byte/hash).
- Keep the scope small. Build only what the user asks for.
- Before adding a dependency, check if the project already uses it.
- Upload/publish/ghi contract actions (web UI + CLI + indexer) wait only for Freenet node PUT/UPDATE ack, River-style: no existence GET before writing and no post-write readback/verification GET in any write flow (media, post, identity, comment, vote, follow, collection, discovery, journal, notification, private message, moderation, release, public feed). Media new contracts use direct PUT; social writes try UPDATE first and fall back to PUT on NOT_FOUND (or direct PUT for known-fresh ids). Contracts propagate on write and are fetched on demand when a reader opens the link. GET-based verification/probe stays only in explicit read paths (viewer/history/download/thumbnails/probe/keeper), never in send/upload/write actions. Upload UI evidence uses `acknowledged` ("Published"), not `verified`.
- Interactive actions (comment/post/message/vote/follow/etc.) must respond to the user in <1s: commit locally/optimistically in the UI immediately and run persistence + contract writes in the background on the dedicated write connection (`writeSocialClient`); never block the UI on node ack, feed reads, journal, or notifications. Only show a failure/retry notice when the background write fails.

### Process

- Do not use LOOP.mdc loop engineering in this repo.
- Do not use an issue tracker (Linear, itsaplan, or other) for this repo.

### Architecture Principles

Code follows **Clean Architecture**: dependencies point inward (entities → use cases → adapters → frameworks). Business rules never depend on UI, DB, or framework details.

#### SOLID

- **S**: One reason to change per module
- **O**: Extend behavior with new types, not edits to stable code
- **L**: Subtypes must honor base contracts
- **I**: Small, role-specific interfaces
- **D**: Inner layers depend on abstractions, not concrete frameworks

#### Frontend: feature layer

Organize by feature under `features/<name>/` (components, hooks, api, types). Features may import `shared/`; `shared/` never imports features. Export only the public surface via `index.ts`.

#### Deep modules

Prefer modules with **simple interfaces and substantial hidden complexity**. Avoid shallow pass-through wrappers. Split only when a module hides real complexity — not to hit arbitrary file-size limits.

#### Design patterns

Use GoF patterns when they match a recurring problem — not for decoration. Catalog: https://refactoring.guru/design-patterns/catalog

#### TypeScript: Effect

Use [Effect](https://effect.website) for TypeScript code: model side effects, errors, and dependencies with `Effect` instead of ad-hoc `Promise`/`try-catch`/singletons. Read [Why Effect](https://effect.website/docs/v4/getting-started/why-effect) for the rationale and follow [Installation](https://effect.website/docs/v4/getting-started/installation) for setup (package, TypeScript config requirements). Follow the Effect v4 docs, not older v3 patterns.

#### UI design: Apple HIG

Design every UI against the [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/) and its eight [design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles): Purpose, Agency, Responsibility, Familiarity, Flexibility, Simplicity, Craft, Delight. Get people straight to the task, make actions reversible, give clear feedback, explain every permission and data use, keep visuals and interactions consistent, and treat accessibility as a requirement from the start. Before building or reviewing a screen, read the matching [Foundations](https://developer.apple.com/design/human-interface-guidelines/foundations), [Patterns](https://developer.apple.com/design/human-interface-guidelines/patterns), and [Components](https://developer.apple.com/design/human-interface-guidelines/components) pages and follow their best practices. On Apple platforms, also follow each page's platform considerations and prefer system components. On other platforms, do not copy Apple-only conventions that conflict with the host platform. Icons stay on Phosphor (below).

#### UI icons

Use [Phosphor Icons](https://github.com/phosphor-icons/homepage#phosphor-icons) for every icon in the UI. Pick the official package for the stack (React: `@phosphor-icons/react`, Vue: `@phosphor-icons/vue`, web: `@phosphor-icons/web`, or the matching port). Do not mix in another icon set.

#### Design tokens

Apply `@freeimg/design-tokens` (`--f-*` variables) to every component in `packages/ui` (both `src/components/` and `src/patterns/`) and to all styles in `apps/web`. Never hardcode hex/rgb colors or introduce a parallel token set; `apps/web` loads `@freeimg/ui/theme.css` (the bridge to `--f-*`) after `@freeimg/design-tokens/tokens.css`.

## Child DOX Index

- `contracts/media-object/AGENTS.md` — `contracts/`: Freenet immutable object contract (Rust/WASM) and its build and hash rules. Parent owns the repo-wide layout.
- `contracts/social-object/AGENTS.md` — `contracts/`: Freeimg Social Protocol WASM contract (14 kinds dispatch theo params, canonical JSON + Ed25519 + CRDT/LWW merge, global public-feed). Parent owns repo-wide layout.
- `contracts/view-object/AGENTS.md` — `contracts/`: Freeimg View WASM contract riêng (`fimgur.view.v1`, sharded view receipt ẩn danh, merge theo `viewId`). Parent owns repo-wide layout.
- `delegates/user-vault/AGENTS.md` — `delegates/`: Freenet user-vault delegate WASM giữ encrypted identity-vault blob trong secret store theo từng website app. Parent owns repo-wide layout.
- `packages/media/AGENTS.md` — `packages/`: FreeMedia v1 client library (protocol, crypto, RS, manifest, transport, store, custodian, Keeper). Parent owns workspace layout.
- `packages/protocol/AGENTS.md` — `@freeimg/protocol`: Freeimg Social Protocol SDK (canonical JSON, crypto, params/schema/merge, builders, transports, client, projections, forward-secret private encryption/prekeys, user-vault delegate client). Parent owns workspace layout.
- `docs/free-media/AGENTS.md` — `docs/`: FreeMedia v1 spec, ADR, and threat model. Parent owns project scope.
- `docs/freeimg-protocol/AGENTS.md` — `docs/`: Freeimg Social Protocol v1 spec (params, schema, merge, caps, sharding, URL, encryption). Parent owns project scope.
- `tests/media/AGENTS.md` — `tests/`: FreeMedia node:test unit tests and the local peer smoke test. Parent owns repo-wide layout.
- `tests/protocol/AGENTS.md` — `tests/`: Freeimg Social Protocol unit tests and peer smoke test. Parent owns repo-wide layout.
- `tools/AGENTS.md` — `tools/`: build scripts, local peer lab, dev server. Parent owns repo-wide layout.
- `packages/core/AGENTS.md` — `@freeimg/core`: Freeimg upload flow, legacy share token + stable social route URLs. Parent owns workspace layout.
- `packages/embed/AGENTS.md` — `packages/`: `@freeimg/embed`: reusable browser ESM package for other Freenet websites to load + verify a public Freeimg image (token, reference, or `#/p/...` post link) and get a blob URL; self-contained `dist/index.js` with inlined wasm. Parent owns workspace layout.
- `packages/design-tokens/AGENTS.md` — `@freeimg/design-tokens`: DTCG JSON source, compiler và generated CSS/TS. Parent owns workspace layout và 2 draft design docs ở root.
- `packages/ui/AGENTS.md` — `@freeimg/ui`: React primitive/pattern dùng lại, theme bridge sang `--f-*`, đã nối vào `apps/web`. Parent owns workspace layout.
- `apps/web/AGENTS.md` — TanStack Start SPA nối Freeimg Social Protocol: identity vault/recovery/device keys, avatar/banner, upload → post, feed/trending/top/following/search/tag/profile, comments/votes, collections/bookmarks, notifications, forward-secret private messages, moderation, release registry, website container build. Parent owns workspace layout.
- `apps/cli/AGENTS.md` — CLI upload/download, social flow đầy đủ ngang web (identity/vault/profile/devices, post/feed/journal/search, comment/vote/view/follow/handle/collection/bookmark, message/inbox/outbox, notify, moderation/local lists, release registry) và FreeMedia Keeper. Parent owns workspace layout.
- `apps/indexer/AGENTS.md` — daemon discovery indexer đọc nguồn, verify post, tính score + view count và publish index latest/trending/top/tag/search + bucket `top/popular` bằng publisher key. Parent owns workspace layout.

The parent owns the root workspace config (`Cargo.toml`, `package.json`, `pnpm-workspace.yaml`, `.gitignore`), `packages/contract-artifacts/` và `tests/` root tests (`tests/share.test.ts`, `tests/server.test.ts`, `tests/vault.test.ts`).

## Commands

- `pnpm install` · `pnpm start` (dev server 127.0.0.1:8789) · `pnpm test` · `pnpm run test:cli` · `pnpm run test:indexer` · `pnpm run test:stress` · `node tests/media/peer-smoke.ts` · `node tests/protocol/peer-smoke.ts`
- `pnpm cli <command>` (CLI social + Keeper) · `pnpm indexer --help` (discovery indexer daemon)
- `pnpm run test:protocol` · `pnpm run test:protocol:peer`
- `pnpm run build:tokens` / `pnpm run test:tokens` (`@freeimg/design-tokens` DTCG build & check)
- `pnpm run build:embed` (`@freeimg/embed` self-contained `packages/embed/dist/index.js` + d.ts)
- `pnpm --filter @freeimg/ui typecheck` · `pnpm --filter @freeimg/ui test`
- `pnpm run build:web` · `pnpm run build:website` · `pnpm --filter @freeimg/web typecheck`
- `bash tools/scripts/contract.sh` (build media-object, social-object, view-object và user-vault delegate; Rust/cargo chạy qua pueue group `rust`).
- Artifact hash phải khớp `WASM_CODE_HASH_HEX` trong `packages/media/src/protocol.ts` / `SOCIAL_WASM_CODE_HASH_HEX` và `VIEW_WASM_CODE_HASH_HEX` trong `packages/protocol/src/params.ts` / `artifacts.json`.

### Auto deploy frontend

- Sau khi thay đổi frontend (`apps/web`), tự động publish bản cập nhật lên Freenet: `pnpm run build:website` rồi `fdev -p 7509 website update ./apps/web/dist-website --key fimgur --timeout 45` (key live `fimgur`, peer cục bộ cổng 7509). Báo URL/kết quả publish nếu thành công; nếu peer/key không dùng được thì báo rõ chưa publish.
- Contract website live: `CJ36vAjzmxZ4L1NhLQBaT81jaPmjG1bXuaZATQvnNRbU` (key `fimgur` trong `~/.config/freenet/website-keys/fimgur.toml`), URL `http://127.0.0.1:7509/v1/contract/web/CJ36vAjzmxZ4L1NhLQBaT81jaPmjG1bXuaZATQvnNRbU/`. Luôn dùng `website update` với key này cho mọi lần publish frontend; không `website init` key mới và không `website publish` lại (sẽ tạo contract khác).

### Contract WASM backend (cẩn thận, tránh tạo contract dư)

- Contract WASM là bất biến; contract key = `blake3(wasmHash ‖ params)`. Không có bước "deploy backend" riêng: đừng tự chạy `fdev publish contract` / `fdev execute put` để deploy, thử nghiệm hay kiểm tra peer — mỗi wasm hash hoặc params mới tạo một contract vĩnh viễn, để lại rác trên mạng.
- Chỉ PUT/publish contract khi user yêu cầu rõ ràng, với params và state hợp lệ cụ thể; không dùng params rỗng/tạm. Contract thật do client PUT on-demand khi có dữ liệu người dùng.
- Không build lại wasm hay đổi hash khi không được yêu cầu; build wasm chỉ qua `bash tools/scripts/contract.sh` (pueue group `rust`) và giữ hash khớp 3 nơi (`packages/media/src/protocol.ts`, `packages/protocol/src/params.ts`, `packages/contract-artifacts/artifacts.json`).
- Publish website (`fdev website update`) chỉ cập nhật frontend, không deploy hay thay đổi contract backend.
