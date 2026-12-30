# Freeimg — Imgur trên Freenet

Freeimg là dịch vụ lưu ảnh kiểu Imgur chạy trên Freenet. Ảnh được chia shard, mã hoá erasure (Reed-Solomon), xác minh toàn vẹn và lưu dưới dạng các contract bất biến **FreeMedia v1** — không có server trung tâm, không có CDN. Logic FreeMedia được copy từ [Freecord](../freecord) (`packages/media`, `contracts/media-object`).

## Cách hoạt động

- **Upload**: trình duyệt chọn ảnh PNG/JPEG/WebP/GIF → re-encode WebP/JPEG (loại EXIF/GPS/ICC) + thumbnail ≤ 512 px/32 KiB → `FreeMedia.prepare(mode: 'public')` chia shard/parity + manifest → PUT song song lên contract Freenet qua node cục bộ và chỉ chờ node ack (không GET kiểm tra trước/sau PUT); GET chỉ chạy khi người xem/tải ảnh và probe/keeper.
- **Chia sẻ**: reference FreeMedia (`{kind:'media', v:1, binding, descriptor}`) được mã hoá base64url thành link `http://127.0.0.1:8789/#i=<token>` (hoặc URL website Freenet). Link chỉ chứa tham chiếu nhỏ, không chứa byte ảnh.
- **Xem/tải**: mở link → tải manifest + shard từ Freenet → xác minh key/params/SHA-256 → hiển thị thumbnail trước, ảnh gốc sau; thiếu shard thì dựng lại từ parity.
- **Web** dùng TanStack Start SPA (React 19, TanStack Router, Vite 8) giống Freecord; chạy loopback qua dev server hoặc build thành website container một file để publish lên Freenet.

## Cấu trúc

```
contracts/media-object/       Rust/WASM contract bất biến (FMOB v1)
contracts/social-object/      Rust/WASM contract Freeimg Social Protocol (14 kinds, gồm global public-feed)
contracts/view-object/        Rust/WASM contract Freeimg View (fimgur.view.v1, sharded view receipt ẩn danh)
delegates/user-vault/         Rust/WASM delegate giữ encrypted identity vault
packages/media/               @freeimg/media — FreeMedia v1 client (copy từ Freecord)
packages/protocol/            @freeimg/protocol — Freeimg Social Protocol SDK
packages/core/                @freeimg/core — context Freeimg + share link + stable social routes
packages/embed/               @freeimg/embed — package ESM tự chứa để website Freenet khác nhúng ảnh Freeimg (token/reference/link post → blob URL)
packages/contract-artifacts/  wasm artifacts + artifacts.json
apps/web/                     TanStack Start SPA (identity/vault, avatar/banner, post/feed/comment/vote/view/collection/notifications/forward-secret messages/moderation/release)
apps/cli/                     CLI upload/download + social flow + FreeMedia Keeper
apps/indexer/                discovery indexer daemon (verify post, rank by votes/comments/views, publish latest/trending/top/tag/search + top/popular)
tools/dev-server/             loopback server 127.0.0.1:8789 + bridge /media/* và /social/*
tools/lab/                    spawn peer Freenet cô lập cho test
tools/scripts/                build contract/delegate + setup binary
tests/                        node:test unit, peer smoke, multi-peer stress
docs/free-media/              spec, ADR, threat model
docs/freeimg-protocol/         spec social protocol + vault delegate
```

## Yêu cầu

- Node >= 22.12, pnpm 12.30.1
- Rust 1.101.0 + target `wasm32-unknown-unknown` (chỉ khi build lại contract)
- Binary `freenet` 1.0.0 (cho peer local/test) và `fdev` (publish website): `bash tools/scripts/setup-linux.sh`

## Bắt đầu nhanh

```bash
pnpm install

# 1. Chạy một peer Freenet cục bộ (cổng 7509) — dùng peer sẵn có của bạn,
#    hoặc spawn peer cô lập bằng tools/lab/peer.ts trong test/script.

# 2. Chạy Freeimg loopback (mở http://127.0.0.1:8789)
pnpm start            # biến môi trường: PORT (8789), FREENET_PORT (7509)

# 3. Hoặc dùng CLI với peer cục bộ
pnpm cli upload ./photo.png --peer-port 7509
pnpm cli download '<share-url>' --out photo.webp --peer-port 7509

# 4. Social flow + Keeper qua CLI (key file mặc định ~/.config/freeimg/identity.json, mode 0600)
pnpm cli identity new --username alice
pnpm cli post ./photo.png --title "Mountain" --tags nature,travel
pnpm cli comment <authorId>:<postId> "hello" --key-file ~/.config/freeimg/identity.json
pnpm cli vote <authorId>:<postId> up
pnpm cli view record <authorId>:<postId>
pnpm cli view show <authorId>:<postId>
pnpm cli follow <identityId>
pnpm cli message send @bob "encrypted hello"
pnpm cli inbox
pnpm cli keeper track '<share-url>' --state ~/.local/share/freeimg/keeper
pnpm cli keeper check --state ~/.local/share/freeimg/keeper

# 5. Discovery indexer (tùy chọn): đọc latest index của các source và publish index riêng
pnpm indexer --key-file ~/.config/freeimg/indexer-key.json --source <publisher-pubkey> --interval 60
```

Website dùng guest key trong bộ nhớ khi chưa có identity để upload thử ngay; tạo identity một click trong Settings sẽ lưu vault mã hoá bằng recovery key và dùng lại key đó. Prekey bundle được publish tự động để tin nhắn riêng tư dùng X25519 prekey + AES-256-GCM (forward secrecy, legacy static ECDH vẫn đọc được).

## Indexer & Keeper

- `apps/indexer/src/index.ts`: CLI (`--peer-port`, `--key-file`, repeatable `--source`, `--config`, `--interval`, `--max-posts`, `--no-tallies`) và API `Indexer`/`runIndexerOnce`; verify post, đọc vote tally 256 shard + comment pages + view count (16 shard), publish signed `latest`/`trending`/`top`/`tag`/`search` indexes (bucket `all`, `<tag>`, `<token>`) và bucket `top/popular` rank theo view (`scoreEstimate = views * 1000`), tự trim khi gặp cap/`TOO_LARGE`.
- `packages/media/src/keeper.ts` + `pnpm cli keeper ...`: track manifest, `check` shard health, `repair`, `backup` (checksum manifest; chưa có restore), `daemon`.
- Web đọc thêm `trending`/`top`/`search` index của publisher đã cấu hình và fallback về `latest` local khi chưa có indexer. Post public cũng ghi record vào `public-feed` sharded theo ngày (UTC `YYYY-MM-DD`, shard `00..03`) để Explore/Trending/Tag/Search/Following có discovery mặc định không cần cấu hình publisher; indexer cũng đọc global feed làm nguồn.

Upload từ web cần node Freenet chạy ở `ws://127.0.0.1:7509/v1/contract/command` (đổi bằng `FREENET_PORT`).

## Publish website lên Freenet

```bash
pnpm run build:website     # → apps/web/dist-website/index.html (inline JS/CSS/wasm)
fdev -p 7509 website update ./apps/web/dist-website --key fimgur --timeout 45
```

Website container nói websocket trực tiếp tới peer cùng host (`/v1/contract/command`), không cần dev server. Link chia sẻ dùng chính origin website; fragment `#i=<token>` mang reference.

## Giới hạn

| Trường hợp | Giới hạn / hành vi |
| --- | --- |
| Ảnh | PNG/JPEG/WebP/GIF, ≤ 20 MiB, ≤ 40 MP, cạnh ≤ 16384; re-encode WebP, EXIF/GPS/ICC bị loại |
| Thumbnail | ≤ 512 px cạnh, ≤ 32 KiB WebP |
| Shard | capacity 32/128/512 KiB (nhỏ nhất giữ ≤ 8 data shard), tối đa 200 data shard / 250 object, RS 8+2, salt 16 B |
| Manifest | ≤ 256 KiB |
| Link chia sẻ | fragment `#i=<base64url reference>`; reference < 4 KiB |
| Ảnh private | Library hỗ trợ (`mode:'private'`), nhưng Freeimg web/CLI chỉ upload và chia sẻ ảnh public |
| Cache web | `MemoryStore` theo phiên; lịch sử upload (token/tên/kích thước) trong localStorage; outbox tin nhắn đã gửi mã hoá bằng identity key |

Không có server trung tâm, không xoá được ảnh khỏi mạng, không hứa lưu trữ vĩnh viễn: nếu mọi shard/manifest bị evict thì báo `MANIFEST_UNAVAILABLE` / `INSUFFICIENT_SHARDS`. Chi tiết bảo mật: `docs/free-media/threat-model.md`, quyết định: `docs/free-media/adr-0001.md`.

## Kiểm chứng

```bash
pnpm test                                  # media + protocol + cli + indexer + shapec/vault/server/outbox/avatar tests
pnpm run test:stress                       # 2 peer cô lập: concurrent merge, 30 voters, near-cap discovery
node tests/media/peer-smoke.ts             # peer Freenet thật: PUT/GET, private + public image
node tests/protocol/peer-smoke.ts          # peer thật: identity/post/comment/vote
pnpm --filter @freeimg/web typecheck        # TypeScript strict
pnpm run build:web                         # Vite SPA loopback (dist/client + dist/server)
pnpm run build:website                     # website container một file
cargo test -p fimgur-media-object          # 6 Rust test (chạy qua pueue group rust)
cargo test -p fimgur-social-object         # 7 Rust test
cargo test -p fimgur-view-object           # 4 Rust test
cargo test -p fimgur-user-vault            # 8 Rust test
```

Artifact wasm:
- `packages/contract-artifacts/dist/freeimg-media-object.wasm`, blake3 `0ec077312ec9305646932a55485299c5b26efa7c966ff2d29779eacd6d276f7b` (trùng byte với FreeMedia v1 của Freecord; `WASM_CODE_HASH_HEX` trong `packages/media/src/protocol.ts`).
- `packages/contract-artifacts/dist/freeimg-social-object.wasm`, blake3 `b1877167b44e0854767e510937ca705269bb3d58ef843ed6873ed3c00daaec5f` (thêm `public-feed`; hash cũ `d7d2ed66…` không được client mới đọc tự động).
- `packages/contract-artifacts/dist/freeimg-view-object.wasm`, blake3 `f70091f7236a7e092eec73f983a2da4df5eac8c9d97b91c40f33c3872473c5ff` (`VIEW_WASM_CODE_HASH_HEX` trong `packages/protocol/src/params.ts`; contract riêng để giữ nguyên hash social).
- `packages/contract-artifacts/dist/freeimg-user-vault.wasm`, blake3 `2b4dd456ae0330f2740eaf628bc3faf7b657fa48921a2816775db95e0ebb1de4`.

Ghi chú: peer test dùng thư mục tạm cô lập. Nếu chưa tải `.bin/freenet`, `tools/lab/peer.ts` tự dùng `../freecord/.bin/freenet` nếu có.
