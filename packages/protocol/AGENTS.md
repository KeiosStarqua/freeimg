# packages/protocol/

## Purpose

SDK TypeScript `@fimgur/protocol` cho Fimgur Social Protocol: keypair/ký
Ed25519, canonical JSON, params + contract key, validate/merge state phản
chiếu Rust contract, builder cho mọi loại state/record, transport bộ nhớ và
Freenet websocket, client `FimgurSocial`, projection (vote tally, trending,
handle, discovery, moderation) và mã hoá nội dung riêng tư.

## Ownership

- `src/canonical.ts`: canonical JSON/bytes, parse canonical, `withoutSignature`.
- `src/crypto.ts`: hex/base64url, Ed25519 keypair/sign/verify, sha256/shard,
  blake3 contract key, seal/open private collection (HKDF-SHA256 + AES-256-GCM),
  encrypt/decrypt private message (Ed25519→X25519 static ECDH + HKDF + AES-GCM).
- `src/params.ts`: `TAGS`, `CAPS`, `SOCIAL_WASM_CODE_HASH_HEX`,
  `paramsFor.*`, parse/validate params, ID validators, `randomId`,
  `voteShard`, `socialShard(targetType, targetId, relation)`,
  `socialGraphParams(..., relation)` cho `follow|block|mute`.
- `src/schema.ts`: validate từng kind mirror Rust, `decodeState`,
  `validateStateBytes`, `mergeStates`, `mergeSignedDocs`, `mergeRecordLogs`.
- `src/build.ts`: builder state/record có ký + tự validate; `makeDeviceGrant`
  (bind `epoch`), `buildIdentityState`, `buildPostState`/`editPostState`/
  `deletePostState`, `buildCollectionState` (private entries tuỳ ý cho
  encrypted personal lists), `buildReleaseState`, `buildDiscoveryState`,
  `buildJournalEntry`, `buildCommentRecord`, `buildVoteRecord`,
  `buildSocialEdgeRecord` (`relation`), `buildHandleClaim`,
  `buildNotificationRecord`, `buildPrivateMessageRecord`,
  `buildModerationRecord` (`label|report|filter`), `makeRecordLogState`.
- `src/transport.ts`: `SocialTransport`, `MemorySocialTransport`,
  `FreenetSocialTransport` (PUT/UPDATE/GET trên Freenet websocket, serialize
  queue như media transport), `openFreenetWs` (onNotify/onDelegateResponse).
- `src/vault.ts`: `UserVaultDelegate` + `connectUserVaultDelegate` client cho
  Freenet delegate `fimgur-user-vault` (register + application messages
  `get`/`set`/`clear`; ciphertext blob ≤ 12000 base64url chars).
- `src/social.ts`: `FimgurSocial` client cho toàn bộ flow (publish/update
  post, journal, comment, vote + `readAllVotes`/`readVoteTally`, collection,
  social edge follow/block/mute, discovery, notification, private message,
  moderation, release, handle + `resolveHandle`, identity
  `grantDevice`/`revokeDevice` theo epoch) + `journalSegment`.
- `src/projections.ts`: `tallyVotes`, `voteShards`, `trendingScore(Milli)`,
  `handleKey`/`resolveHandleClaim`, `discoveryEntryFromPost`,
  `summarizeModeration`/`isTargetHidden` (labels/reports/filters),
  `sortComments` (`new|old|top|best`) + `bestCommentScore`, `extractMentions`,
  `resolveReleaseTarget`, `sortJournalEntries`.

## Local Contracts

- Wire format/signature/canonical JSON phải khớp tuyệt đối với
  `contracts/social-object`; đổi một bên phải đổi bên kia + rebuild wasm và
  cập nhật hash.
- Không lưu secret vào state public; private collection/message chỉ lưu
  ciphertext + nonce/alg.
- Mọi state/record phải được validate trước khi gửi; gửi kèm single-record
  candidate là đủ vì contract merge CRDT/LWW phía node.
- Không âm thầm drop record khi state đầy: lỗi `TOO_LARGE` nổi lên cho caller
  chọn segment/shard mới.
- Private message dùng static ECDH (chưa forward-secret); nâng cấp double
  ratchet nếu cần threat model mạnh hơn.
- User-vault delegate chỉ nhận/trả encrypted envelope do browser mã hoá
  (WebCrypto PBKDF2-SHA256 + AES-256-GCM); không bao giờ gửi seed/passphrase
  thô. Đổi byte wasm delegate làm đổi delegate key (vault đã lưu không đọc lại
  được) nên coi artifact là frozen.
- Không thêm dependency ngoài `@noble/*` đã pin và `@freenetorg/freenet-stdlib`.

## Work Guidance

- Test: `node --test tests/protocol/protocol.test.ts`.
- Peer thật: `node tests/protocol/peer-smoke.ts` (cần binary `freenet`; dùng
  `tools/lab/peer.ts`).
- Đổi hash wasm: rebuild qua `pueue add --group rust -- bash tools/scripts/contract.sh`,
  tính blake3 bằng `@noble/hashes/blake3.js`, cập nhật
  `packages/protocol/src/params.ts` và `packages/contract-artifacts/artifacts.json`.

## Verification

- `node --test tests/protocol/protocol.test.ts`; `node tests/protocol/peer-smoke.ts`.

## Child DOX Index

Không có child doc.
