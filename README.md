# Fimgur — Imgur trên Freenet

Fimgur là dịch vụ lưu ảnh kiểu Imgur chạy trên Freenet. Ảnh được chia shard, mã hoá erasure (Reed-Solomon), xác minh toàn vẹn và lưu dưới dạng các contract bất biến **FreeMedia v1** — không có server trung tâm, không có CDN. Logic FreeMedia được copy từ [Freecord](../freecord) (`packages/media`, `contracts/media-object`).

## Cách hoạt động

- **Upload**: trình duyệt chọn ảnh PNG/JPEG/WebP/GIF → re-encode WebP (loại EXIF/GPS/ICC) + thumbnail ≤ 512 px/32 KiB → `FreeMedia.prepare(mode: 'public')` chia shard/parity + manifest → PUT từng object lên contract Freenet qua node cục bộ → GET xác minh lại.
- **Chia sẻ**: reference FreeMedia (`{kind:'media', v:1, binding, descriptor}`) được mã hoá base64url thành link `http://127.0.0.1:8789/#i=<token>` (hoặc URL website Freenet). Link chỉ chứa tham chiếu nhỏ, không chứa byte ảnh.
- **Xem/tải**: mở link → tải manifest + shard từ Freenet → xác minh key/params/SHA-256 → hiển thị thumbnail trước, ảnh gốc sau; thiếu shard thì dựng lại từ parity.
- **Web** dùng TanStack Start SPA (React 19, TanStack Router, Vite 8) giống Freecord; chạy loopback qua dev server hoặc build thành website container một file để publish lên Freenet.

## Cấu trúc

```
contracts/media-object/       Rust/WASM contract bất biến (FMOB v1)
packages/media/               @fimgur/media — FreeMedia v1 client (copy từ Freecord)
packages/core/                @fimgur/core — context Fimgur + share link + upload flow
packages/contract-artifacts/  fimgur-media-object.wasm + artifacts.json
apps/web/                     TanStack Start SPA (upload, viewer, lịch sử)
apps/cli/                     CLI upload/download
tools/dev-server/             loopback server 127.0.0.1:8789 + bridge /media/put|get
tools/lab/                    spawn peer Freenet cô lập cho test
tools/scripts/                build contract + setup binary
tests/                        node:test unit + peer smoke
docs/free-media/              spec, ADR, threat model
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

# 2. Chạy Fimgur loopback (mở http://127.0.0.1:8789)
pnpm start            # biến môi trường: PORT (8789), FREENET_PORT (7509)

# 3. Hoặc dùng CLI với peer cục bộ
node apps/cli/src/index.ts upload ./photo.png --peer-port 7509
node apps/cli/src/index.ts download '<share-url>' --out photo.webp --peer-port 7509
```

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
| Ảnh private | Library hỗ trợ (`mode:'private'`), nhưng Fimgur web/CLI chỉ upload và chia sẻ ảnh public |
| Cache web | `MemoryStore` theo phiên; lịch sử upload (token/tên/kích thước) trong localStorage |

Không có server trung tâm, không xoá được ảnh khỏi mạng, không hứa lưu trữ vĩnh viễn: nếu mọi shard/manifest bị evict thì báo `MANIFEST_UNAVAILABLE` / `INSUFFICIENT_SHARDS`. Chi tiết bảo mật: `docs/free-media/threat-model.md`, quyết định: `docs/free-media/adr-0001.md`.

## Kiểm chứng

```bash
pnpm test                                  # 17 unit FreeMedia + 3 test core/server
node tests/media/peer-smoke.ts             # peer Freenet thật: PUT/GET, private + public image
pnpm --filter @fimgur/web typecheck        # TypeScript strict
pnpm run build:web                         # Vite SPA loopback (dist/client + dist/server)
pnpm run build:website                     # website container một file
cargo test -p fimgur-media-object          # 6 Rust test (chạy qua pueue group rust)
```

Artifact wasm: `packages/contract-artifacts/dist/fimgur-media-object.wasm`, blake3 `0ec077312ec9305646932a55485299c5b26efa7c966ff2d29779eacd6d276f7b` (trùng byte với FreeMedia v1 của Freecord; `WASM_CODE_HASH_HEX` trong `packages/media/src/protocol.ts`).

Ghi chú: peer test dùng thư mục tạm cô lập. Nếu chưa tải `.bin/freenet`, `tools/lab/peer.ts` tự dùng `../freecord/.bin/freenet` nếu có.
