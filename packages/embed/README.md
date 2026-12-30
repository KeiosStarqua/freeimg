# @freeimg/embed

Load a public Freeimg image on another Freenet website. No `<img src>` endpoint exists: the page runs the FreeMedia client, fetches the shards from the local Freenet node (same-origin websocket), verifies them and returns a blob URL.

## Build

```bash
pnpm --filter @freeimg/embed build
# → dist/index.js (self-contained ESM, wasm inlined) + dist/index.d.ts
```

Other Freenet sites can import the workspace package or copy `dist/index.js` into their bundle.

## Usage

```ts
import { loadFreeimgImage } from '@freeimg/embed'

const img = document.querySelector('img')!
const loaded = await loadFreeimgImage(
  // 'http://127.0.0.1:7509/v1/contract/web/KEY/#/p/<author>:<postId>'
  // or '...#i=<token>' / '...#/i/<token>' / raw token / reference object
  postLink,
)
img.src = loaded.url
// later: loaded.revoke()
```

For a raw social token not in a `#/p/...` link, pass the uploader pubkey:

```ts
await loadFreeimgImage(token, { authorId: authorHex })
```

Legacy `#i=` / `#/i/` uploads use the `fimgur` context automatically.

## Options

- `authorId`, `conversationId`, `epoch`: override the FreeMedia context (must match the reference).
- `wsUrl`: Freenet node websocket; defaults to same-origin `/v1/contract/command`.
- `timeoutMs`, `signal`: request timeout/abort.
- `media`, `social`: inject custom readers (tests / existing clients).

## Notes

- Only public images work; links degrade with `MANIFEST_UNAVAILABLE` / `INSUFFICIENT_SHARDS` if the shards are gone.
- Call `revoke()` when removing an image to free its blob URL.
