# packages/protocol/

## Purpose

SDK TypeScript `@freeimg/protocol` cho Freeimg Social Protocol: keypair/ký
Ed25519, canonical JSON, params + contract key, validate/merge state phản
chiếu Rust contract, builder cho mọi loại state/record, transport bộ nhớ và
Freenet websocket, client `FreeimgSocial`, projection (vote tally, trending,
handle, discovery, moderation) và mã hoá nội dung riêng tư.

## Ownership

- `src/canonical.ts`: canonical JSON/bytes, parse canonical, `withoutSignature`.
- `src/crypto.ts`: hex/base64url, Ed25519 keypair/sign/verify, sha256/shard,
  blake3 contract key, seal/open private collection (HKDF-SHA256 + AES-256-GCM),
  legacy private message v1 (Ed25519→X25519 static ECDH + HKDF + AES-GCM),
  forward-secret private message v2 (`fimgur.privmsg.v2` envelope, ephemeral +
  SPK/OTK X3DH, AAD-bound routing), prekey bundle sign/validate/encode,
  `PrekeyStore` + `MemoryPrekeyStore`.
- `src/params.ts`: `TAGS`, `CAPS`, `SOCIAL_WASM_CODE_HASH_HEX`,
  `paramsFor.*`, parse/validate params, ID validators, `randomId`,
  `voteShard`, `socialShard(targetType, targetId, relation)`,
  `socialGraphParams(..., relation)` cho `follow|block|mute`,
  `publicFeedDay`, `publicFeedShard` (sha256(authorId)[0] % 4),
  `publicFeedShards()` (`00..03`) và `paramsFor.publicFeed(day, shard)`;
  `VIEW_WASM_CODE_HASH_HEX`, `paramsFor.view(postId, epoch, shard, segment)`,
  `viewShard(viewId)` (sha256[0] % 16, `00..0f`), `viewShards()`,
  `viewPageParams`, `DEFAULT_VIEW_DEDUPE_MS` (30 phút).
- `src/schema.ts`: validate từng kind mirror Rust, `decodeState`,
  `validateStateBytes`, `mergeStates`, `mergeSignedDocs`, `mergeRecordLogs`.
- `src/build.ts`: builder state/record có ký + tự validate; `makeDeviceGrant`
  (bind `epoch`), `buildIdentityState`, `buildPostState`/`editPostState`/
  `deletePostState`, `buildCollectionState` (private entries tuỳ ý cho
  encrypted personal lists), `buildReleaseState`, `buildDiscoveryState`,
  `buildJournalEntry`, `buildCommentRecord`, `buildVoteRecord`,
  `buildSocialEdgeRecord` (`relation`), `buildHandleClaim`,
  `buildNotificationRecord`, `buildPrivateMessageRecord` (optional
  pre-encrypted `ciphertext`), `buildPrekeyBundleRecord` (owner inbox
  `prekeys/1`, `messageId: prekey:bundle`), `signRecord`,
  `buildModerationRecord` (`label|report|filter`), `buildPublicFeedRecord`
  (record-log global feed, ký domain `fimgur.public-feed-entry.v1`, có
  `deleted` tombstone), `buildViewRecord` (view receipt ẩn danh,
  `{viewId, postId, viewerId, viewedAt, epoch, shard, segment, revision,
  signature}`), `makeRecordLogState`.
- `src/transport.ts`: `SocialTransport`, `MemorySocialTransport`,
  `FreenetSocialTransport` (PUT/UPDATE/GET trên Freenet websocket, serialize
  queue như media transport, retry một lần trên connection mới khi websocket
  đóng giữa request; `put` UPDATE trước, fallback PUT khi NOT_FOUND (classify
  gồm missing contract parameters/parameters not found/could not get the
  contract/no fetch was started/not hosted), không existence GET;
  `put(..., { create: true })` PUT thẳng cho contract mới; nhận thêm
  `viewWasm`/`viewWasmHash` để ghi/đọc kind `view` bằng WASM `view-object` riêng;
  `MemorySocialTransport` chọn `viewCodeHash` cho kind `view`),
  `openFreenetWs` (onNotify/onDelegateResponse).
- `src/vault.ts`: `UserVaultDelegate` + `connectUserVaultDelegate` client cho
  Freenet delegate `fimgur-user-vault` (register + application messages
  `get`/`set`/`clear`; ciphertext blob ≤ 12000 base64url chars).
- `src/social.ts`: `FreeimgSocial` client cho toàn bộ flow (`putDocument`/`putRecord`
  gọi thẳng `transport.put`, không pre-read/GET; fallback `transport.update`
  không GET khi PUT lỗi do concurrent writer; `publishPost` random postId dùng
  `{ create: true }` PUT thẳng; update/record cùng đi qua update-first của
  transport)
  (publish/update
  post, journal, comment, vote (`castVote` tính revision local từ tham số/cache
  per target+voter, không pre-read GET; `{ create: true }` PUT thẳng bucket mới)
  + `readAllVotes`/`readVoteTally`, view
  (`recordView`, `readViewsPage`, `readAllViews` đọc 16 shard × segment,
  `readViewCount`), collection,
  social edge follow/block/mute, discovery, notification, private message
  (legacy v1 + v2 forwarding with `publishPrekeyBundle`/`ensurePrekeyBundle`/
  `readPrekeyBundle`/`sendForwardSecretPrivateMessage`,
  `readPrivateInbox({prekeyStore})`/`readPrivateInboxSegments` and
  `decryptPrivateInboxSegments` (decrypt pre-fetched segments together) skip
  prekey bundles and rotate consumed OTKs), moderation, release, handle +
  `resolveHandle`, identity
  `grantDevice`/`revokeDevice` theo epoch, global public feed
  `publishPublicFeedEntry`/`readPublicFeedShard`/`readPublicFeedDay`) +
  `journalSegment`.
- `src/projections.ts`: `tallyVotes`, `voteShards`, `summarizeViews`
  (`{count, viewers}` dedupe theo `viewId`), `trendingScore(Milli)`,
  `handleKey`/`resolveHandleClaim`, `discoveryEntryFromPost`,
  `summarizeModeration`/`isTargetHidden` (labels/reports/filters),
  `mergePublicFeedRecords` (LWW theo `authorId/postId`, bỏ tombstone),
  `sortComments` (`new|old|top|best`) + `bestCommentScore`, `extractMentions`,
  `resolveReleaseTarget`, `sortJournalEntries`.

## Local Contracts

- Wire format/signature/canonical JSON phải khớp tuyệt đối với
  `contracts/social-object`; đổi một bên phải đổi bên kia + rebuild wasm và
  cập nhật hash. Kind `view` khớp `contracts/view-object` (WASM hash riêng
  `VIEW_WASM_CODE_HASH_HEX`); không thêm kind này vào social-object vì sẽ đổi
  hash social và làm mất contract cũ.
- Không lưu secret vào state public; private collection/message chỉ lưu
  ciphertext + nonce/alg.
- Mọi state/record phải được validate trước khi gửi; gửi kèm single-record
  candidate là đủ vì contract merge CRDT/LWW phía node.
- Global public feed là record-log kind `public-feed`, params
  `["fimgur.public-feed.v1", day UTC YYYY-MM-DD, shard 00..03]`; record ký
  bởi tác giả (domain `fimgur.public-feed-entry.v1`), key merge
  `authorId/postId`, scope day/shard + shard tác giả bắt buộc khớp; tombstone
  `deleted:true` tăng `revision`.
- Không âm thầm drop record khi state đầy: lỗi `TOO_LARGE` nổi lên cho caller
  chọn segment/shard mới.
- Private message v1 static ECDH giữ nguyên cho ciphertext cũ/recipient chưa
  có bundle; v2 forward-secret dùng prekey bundle ký Ed25519 (`fimgur.prekey-bundle.v1`)
  trong inbox `prekeys/1`, X3DH (SPK + OTK tuỳ chọn + sender static), envelope
  `b64u('fimgur.privmsg.v2\n' + JSON)` trong field `ciphertext` (không đổi
  contract schema/Rust), OTK private bị xoá sau khi giải mã và bundle được
  republish revision+1.
- User-vault delegate chỉ nhận/trả encrypted envelope do browser mã hoá
  (WebCrypto PBKDF2-SHA256 + AES-256-GCM); không bao giờ gửi seed/passphrase
  thô. Đổi byte wasm delegate làm đổi delegate key (vault đã lưu không đọc lại
  được) nên coi artifact là frozen.
- Không thêm dependency ngoài `@noble/*` đã pin và `@freenetorg/freenet-stdlib`.

## Work Guidance

- Test: `node --test tests/protocol/protocol.test.ts tests/protocol/forward-secrecy.test.ts`.
- View contract: `VIEW_WASM_CODE_HASH_HEX` = `f70091f7236a7e092eec73f983a2da4df5eac8c9d97b91c40f33c3872473c5ff`; đọc/ghi view cần `viewWasm` trong `FreenetSocialTransport`.
- Peer thật: `node tests/protocol/peer-smoke.ts` (cần binary `freenet`; dùng
  `tools/lab/peer.ts`).
- Đổi hash wasm: rebuild qua `pueue add --group rust -- bash tools/scripts/contract.sh`,
  tính blake3 bằng `@noble/hashes/blake3.js`, cập nhật
  `packages/protocol/src/params.ts` và `packages/contract-artifacts/artifacts.json`.

## Verification

- `node --test tests/protocol/protocol.test.ts tests/protocol/forward-secrecy.test.ts`; `node tests/protocol/peer-smoke.ts`.

## Child DOX Index

Không có child doc.
