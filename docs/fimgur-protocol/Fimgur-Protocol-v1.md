# Fimgur Protocol v1

Fimgur sử dụng ba protocol độc lập:

| Protocol | Trách nhiệm | Nơi triển khai |
| --- | --- | --- |
| FreeMedia v1 | Lưu trữ/chia sẻ media bất biến | `contracts/media-object`, `packages/media` |
| Fimgur Social Protocol v1 | Danh tính, bài đăng, bình luận, vote, collection, social graph, discovery, notification, private inbox, moderation, release registry | `contracts/social-object`, `packages/protocol` |
| Freenet Network | Lưu trữ và đồng bộ contract phân tán | Freenet Core |

FreeMedia v1 giữ nguyên (params `FMOB` 42 byte, shard/parity/manifest/thumbnail).
Social Protocol không chứa byte ảnh: post chỉ giữ `MediaReference` records trỏ
tới FreeMedia objects.

## 1. Contract chung

Toàn bộ 13 loại social contract dùng chung một WASM binary
`packages/contract-artifacts/dist/fimgur-social-object.wasm`:

- Crate: `fimgur-social-object`
- `blake3(wasm)`: `d7d2ed66603cce954aa8ca8b1a1fcbeb0297513b1b2fd3ea17a159d8c542924b`
- Khớp `SOCIAL_WASM_CODE_HASH_HEX` (`packages/protocol/src/params.ts`) và
  `packages/contract-artifacts/artifacts.json`.
- Loại contract chọn bằng phần tử đầu của params; contract key là
  `blake3(wasm_hash || params)` (đúng cách Freenet tính instance id).

### 1.1 Encoding

State/params/records là **canonical JSON** UTF-8:

- object keys sort theo UTF-8 byte;
- chỉ safe integer (không float), string/boolean/null/array/object;
- không khoảng trắng, không key trùng, không trailing bytes; contract từ chối
  mọi input không ở dạng canonical (parse rồi canonicalize phải khớp byte).
- Giới hạn params: 1024 byte.

### 1.2 Chữ ký

Ed25519 (hex lowercase). Public key 32 byte = 64 hex; signature 64 byte = 128 hex.

```
message = "fimgur.sig.v1\n" + domain + "\n" + canonical_json(payload)
```

`payload` là object state/record bỏ field `signature`. Domain theo loại:

| Domain | Dùng cho |
| --- | --- |
| `fimgur.<kind>.v1` (tag contract) | `signature` của signed-doc state |
| `fimgur.identity-device.v1` | device grant `{identity, device}` ký bởi root |
| `fimgur.handle-claim.v1` | handle claim record |
| `fimgur.journal-entry.v1` | journal entry |
| `fimgur.comment.v1` | comment record |
| `fimgur.vote.v1` | vote record |
| `fimgur.social-edge.v1` | social edge record |
| `fimgur.notification.v1` | notification record |
| `fimgur.private-message.v1` | private message record |
| `fimgur.moderation-record.v1` | moderation record |

### 1.3 Hai họ merge

1. **Signed-doc** — state là một tài liệu được ký bởi owner/authority. Merge
   giữa các state bằng `(primary, revision, canonical state bytes)` lớn hơn
   thắng (commutative, idempotent). `primary` là `deviceEpoch` với identity và
   `0` với các kind khác, nên root revocation luôn thắng state cũ của device
   dù revision device cao hơn. Gửi lại state cũ không downgrade state hiện tại.
   Gồm: `identity`, `post`, `collection`, `release-registry`, `discovery-index`.
2. **Record-log** — state `{version:1, kind, records:[...]}` chứa các record
   được ký riêng lẻ, sort tăng dần theo merge key. Mỗi record LWW theo
   `(revision, canonical record bytes)`; merge là union max theo từng key.
   Bất kỳ ai cũng append được record hợp lệ mà không cần owner online.
   Gồm: `handle-registry`, `user-journal`, `comment-page`, `vote-bucket`,
   `social-graph`, `notification-inbox`, `private-inbox`, `moderation`.

Nếu state sau merge vượt cap, contract trả `InvalidUpdate` (client thấy
`TOO_LARGE`) — không âm thầm bỏ record. Client chọn segment/shard tiếp theo.

`summarize_state` = SHA-256(state); `get_state_delta` trả full state nếu
summary khác, rỗng nếu trùng. State rỗng là trạng thái chưa khởi tạo hợp lệ.

## 2. Params, state schema và giới hạn

Tất cả params là canonical JSON array bắt đầu bằng tag. Cap là giới hạn logic
của protocol v1 (chưa phải giới hạn được Freenet Core xác nhận; kiểm thử thêm
với nhiều peer khi tăng cap).

| Kind | Params | Cap | Merge | Signer |
| --- | --- | --- | --- | --- |
| `identity` | `["fimgur.identity.v1", rootPubKey]` | 32 KiB | signed-doc | root hoặc device được root uỷ quyền |
| `handle` | `["fimgur.handle.v1", handle]` | 8 KiB | record-log | owner claim |
| `post` | `["fimgur.post.v1", authorPubKey, postId]` | 256 KiB | signed-doc | author |
| `collection` | `["fimgur.collection.v1", ownerPubKey, collectionId]` | 256 KiB | signed-doc | owner |
| `release` | `["fimgur.release.v1", protocol, authorityPubKey]` | 64 KiB | signed-doc | authority |
| `discovery` | `["fimgur.discovery.v1", indexKind, publisherPubKey, bucket, shard]` | 512 KiB | signed-doc | publisher |
| `journal` | `["fimgur.journal.v1", userIdPubKey, segment]` | 256 KiB | record-log | userId |
| `comment` | `["fimgur.comment.v1", postId, epoch, shard, segment]` | 512 KiB | record-log | comment author |
| `vote` | `["fimgur.vote.v1", targetId, shard]` | 1 MiB | record-log | voter |
| `social` | `["fimgur.social.v1", userIdPubKey, shard]` | 256 KiB | record-log | userId |
| `notification` | `["fimgur.notification.v1", userIdPubKey, segment]` | 256 KiB | record-log | sender |
| `private` | `["fimgur.private.v1", userIdPubKey, segment]` | 256 KiB | record-log | sender |
| `moderation` | `["fimgur.moderation.v1", providerPubKey]` | 256 KiB | record-log | actor (label: provider, report: reporter) |

ID/quy ước:

- public key/identity id = 64 hex lowercase; postId/collectionId/recordId/
  messageId/eventId = `[A-Za-z0-9_.:-]{1,64}` (eventId tới 128, targetId tới 160);
- handle = `[a-z0-9_]{3,32}`; tag = `[a-z0-9_-]{1,32}`;
- segment = 1–2 phần `[A-Za-z0-9_.-]{1,24}` cách nhau bởi `/`, ví dụ
  `2026-12/00001`; shard = 2 hex lowercase;
- indexKind ∈ `latest|trending|top|tag|search`.

### 2.1 identity

State signed-doc:
`{version:1, publicKey:rootPub, username, displayName, bio, links[], avatar?,
banner?, devices:[{key, proof}], deviceEpoch, signer, revision, signature}`.

- `publicKey == rootPubKey`; username `[a-z0-9_.-]{1,32}`; displayName ≤ 64 B,
  bio ≤ 1024 B, links ≤ 16 (mỗi link 1–256 B); avatar/banner là object ≤ 4096 B.
- `devices` ≤ 16, sort theo key, mỗi `proof` là chữ ký root domain
  `fimgur.identity-device.v1` trên `{identity, device, epoch}`; `epoch` phải
  khớp `deviceEpoch` của state.
- `signer` phải là root hoặc một device có proof hợp lệ cho đúng epoch; state
  signature verify bằng `signer`.
- `deviceEpoch` tăng mỗi lần root thay đổi device list. `grantDevice` /
  `revokeDevice` (SDK) bump epoch và cấp lại proof cho các device còn lại;
  state device cũ (epoch thấp) không thể thắng root revocation vì merge rank
  ưu tiên `deviceEpoch` trước `revision`.
- Root luôn recovery được bằng root key + epoch/revision cao hơn.
- Revision ≥ 1; `deviceEpoch ≥ 0`.

### 2.2 handle-registry

Record: `{handle, owner, identityId, revision, signature}`; ký bởi `owner`,
`identityId == owner`, handle khớp params. Merge key = owner. Client resolve
`name~<4 hex đầu của owner>` bằng `resolveHandleClaim`; nhiều claim cùng tên
tồn tại song song (không có unique global username trong môi trường
permissionless).

### 2.3 post

State: `{version:1, postId, authorId, title, description, tags[], items[],
visibility:"public"|"unlisted", status:"active"|"deleted", contentWarning?,
createdAt, updatedAt, revision, signature}`.

- `items` ≤ 64, mỗi item:
  `{id, reference, kind:"image"|"gif"|"video", width, height, caption?, altText?}`;
  `reference` là object `MediaReference` ≤ 4096 B; id duy nhất; width/height
  1..16384, diện tích ≤ 40 MP.
- `tags` ≤ 16, sort unique; title ≤ 256 B; description ≤ 8192 B;
  contentWarning ≤ 256 B; `updatedAt ≥ createdAt`.
- Post chỉ giữ reference, không chứa byte media.

### 2.4 user-journal

Record: `{authorId, eventId, type, target, timestamp, sequence, signature}`.
`type` ∈ `post.created|post.updated|post.deleted|comment.created|
collection.updated`; `target` 1–160 B; `sequence ≥ 1`; merge key = eventId.
Unlisted/private history không được ghi vào public journal (quy ước client).
Client helper `journalSegment(date, index)` → `YYYY-MM/NNNNN`.

### 2.5 comment-page

Record: `{commentId, postId, authorId, content, revision, createdAt, deleted,
signature, parentId?, attachment?, updatedAt?}`.

- `postId == params.postId`; content ≤ 8192 B; nếu `deleted` thì content phải
  rỗng (tombstone); attachment object ≤ 4096 B; parentId 1–160 B (quy ước
  `authorId:commentId`); merge key = `authorId/commentId`; LWW revision.
- Nested replies, ảnh/GIF qua attachment, edit (tăng revision), tombstone.
- Trang comment phân trang bằng params `(postId, epoch, shard, segment)`;
  client retry segment kế tiếp khi `TOO_LARGE`, không mất event.

### 2.6 vote-bucket

Record: `{targetId, voterId, value:-1|0|1, revision, signature}`.
Merge key = voterId; LWW revision. Shard = 2 hex đầu của
`sha256(utf8(voterId))`; record phải khớp shard trong params.
Tally tính từ record đã verify (`tallyVotes`), không tin counter client.
Mỗi target có tối đa 256 bucket (`00`..`ff`).

### 2.7 collection

State: `{version:1, collectionId, owner, name, visibility:
"public"|"unlisted"|"private", entries:[{postId, addedAt, position}],
description?, encrypted?, revision, signature}`.

- Entries ≤ 512, sort tăng theo `(position, postId)`.
- `visibility:"private"`: bắt buộc `name:""`, không `description`,
  `entries:[]`, và có `encrypted:{alg:"aes-256-gcm", nonce, ciphertext}`
  (base64url; nonce 12 B, ciphertext ≥ 17 B). Plaintext `{name, description?,
  entries}` được mã hoá bằng khoá dẫn xuất HKDF-SHA256 từ Ed25519 secret của
  owner + AAD gắn owner/collectionId (`sealPrivateCollection` /
  `openPrivateCollection`). Với collection private, `entries` bên trong
  ciphertext là mảng tuỳ ý (ví dụ block list / muted tags: `{type:"block",
  userId, addedAt}`), nên dùng được làm encrypted personal list.

### 2.8 social-graph

Record: `{userId, relation:"follow"|"block"|"mute", targetType:"user"|"tag",
targetId, active, revision, signature}`; target user phải là pubkey hex, tag
hợp lệ; merge key = `relation/targetType/targetId`; shard = hex đầu của
`sha256(utf8(`${relation}:${targetType}:${targetId}`))`. Unfollow/unblock/unmute
= `active:false` với revision tăng. Block/mute list muốn riêng tư thì lưu
trong encrypted private collection thay vì public social-graph records.

### 2.9 discovery-index

State: `{version:1, index, publisher, bucket, shard, entries[], revision,
signature}`; `entries` ≤ 1024 sort theo `authorId/postId`, mỗi entry:
`{postId, authorId, title, tags[], thumbnail?, createdAt, postRevision,
scoreEstimate}`. `scoreEstimate` là số nguyên không âm (fixed-point ×1000 để
tránh float trong canonical JSON). Indexer ký state bằng key publisher; bất kỳ
ai có thể chạy publisher/indexer riêng. Client verify Post contract khi mở bài
và có thể đọc nhiều indexer.

Trending gợi ý (`projections.ts`):

```
score = (upvotes - downvotes + 0.5 * comments) / (ageHours + 2)^1.3
scoreEstimate = round(max(0, score) * 1000)
```

Projection bổ sung: `sortComments` hỗ trợ `new|old|top|best` (best dùng Wilson
lower bound 95% qua `bestCommentScore`), `extractMentions` parse
`@handle`/`@handle~suffix`, `resolveReleaseTarget` đi migration chain.

`FimgurSocial` có thêm `grantDevice`/`revokeDevice`, `readAllVotes` /
`readVoteTally` (đọc đủ 256 shard) và `resolveHandle`.

### 2.10 notification-inbox

Record: `{eventId, recipientId, senderId, type, targetId, createdAt,
revision, signature}`; `recipientId == params.userId`; type ∈ `comment|reply|
mention|follow|message`; sender ký record. Merge key = `senderId/eventId` để
sender khác không thể đè/chiếm eventId của người khác (anti-replay/collision).
Phân trang theo `(userId, segment)`.

### 2.11 private-inbox

Record: `{messageId, senderId, recipientId, ciphertext, createdAt, revision,
signature}`; `recipientId == params.userId`; ciphertext base64url ≤ 100000 ký
tự; merge key = `senderId/messageId`.

Mã hoá (`encryptPrivateMessage` / `decryptPrivateMessage`): Ed25519 key
chuyển sang X25519 (`ed25519.utils.toMontgomery*`), static ECDH sender↔recipient,
HKDF-SHA256 (salt = sha256 hai pubkey sort, info gắn messageId), AES-256-GCM
nonce 12 B, AAD gắn sender/recipient/messageId. Cả người gửi và người nhận
đều giải mã được; người thứ ba không. Giới hạn: static ECDH chưa có forward
secrecy — nâng lên double ratchet nếu threat model yêu cầu.

### 2.12 moderation

Record: `{recordId, actorId, kind:"label"|"report"|"filter", targetId,
revision, createdAt, signature, label?, reason?, action?}`; merge key =
`actorId/recordId`.
- `label`: `actorId == providerId` (pubkey trong params), label bắt buộc
  `[a-z0-9_-]{1,32}` (ví dụ `nsfw`, `spam`, `hide`), không có `action`.
- `report`: bất kỳ reporter nào cũng ký được; label optional, reason ≤ 512 B,
  không có `action`.
- `filter`: chỉ provider ký; `action` bắt buộc ∈ `hide|warn|blur`; label/reason
  optional. `isTargetHidden` coi label `hide|spam|nsfw` hoặc filter `hide` là
  ẩn target.
Nhiều provider độc lập = nhiều contract `moderation` với providerId khác nhau.
Moderation chỉ ẩn khỏi gallery/index hợp tác, không xoá được media bất biến đã
bị peer khác sao chép.

### 2.13 release-registry

State: `{version:1, protocol, authority, currentVersion, wasmHash,
migrations:[{from, to, wasmHash}], revision, signature}`; `protocol` và
`authority` khớp params; `wasmHash` = 64 hex; migrations sort by `from`,
`0 < from < to ≤ currentVersion`. Dùng để map protocol → WASM hash/migration
khi nâng cấp code contract (`resolveReleaseTarget` đi theo chain); stable URL
dùng logical ID + resolver thay vì hash rút gọn.

## 3. Stable URL

Legacy `/#i=<token>` giữ nguyên cho FreeMedia share link. Bổ sung trong
`packages/core`:

| Route | Ý nghĩa |
| --- | --- |
| `/#/p/{authorId}:{postId}` | Post |
| `/#/i/{mediaToken}` | Media trực tiếp (cùng token với `#i=`) |
| `/#/u/{identityId}` | Profile (identityId = root pubkey hex) |
| `/#/tag/{tag}` | Tag gallery |
| `/#/c/{ownerId}:{collectionId}` | Collection |
| `/#/search?q=…` | Search |
| `/#/following` | Following feed |
| `/#/trending` | Trending gallery |

`socialMediaContext(authorId)` cung cấp context FreeMedia gắn identity cho
upload social; `FIMGUR_CONTEXT` hiện tại vẫn được giữ cho upload/URL cũ.

## 4. Luồng upload/publish

1. Chuẩn hoá ảnh + thumbnail, upload qua FreeMedia (public/private tuỳ nhu cầu).
2. Tạo `Post` state với `MediaReference` records, ký bằng identity/device key
   (hoặc disposable key cho anonymous upload).
3. PUT post contract + append `post.created` vào user journal.
4. Nếu `public`: publish entry vào `discovery-index` của indexer (latest/tag/
   search/trending). Nếu `unlisted`: bỏ qua discovery; lịch sử quản lý giữ
   riêng.
5. Upload thành công không phụ thuộc indexer online; client có thể gửi lại
   publication event sau.

## 5. User vault delegate

Identity key được mã hoá trong browser rồi lưu trong Freenet delegate
`fimgur-user-vault` (crate `delegates/user-vault`, artifact
`packages/contract-artifacts/dist/fimgur-user-vault.wasm`, blake3
`2b4dd456ae0330f2740eaf628bc3faf7b657fa48921a2816775db95e0ebb1de4`).

- Wire protocol (JSON UTF-8 ≤ 16 KiB, `deny_unknown_fields`):
  `{"op":"get"}` → `{"ok":true,"vault":string|null}`;
  `{"op":"set","vault":"<1..12000 [A-Za-z0-9_-]>"}` → `{"ok":true}`;
  `{"op":"clear"}` → `{"ok":true}`. Lỗi → `{"ok":false,"error":"origin|size|request|vault|store"}`.
- Secret key = `fimgur.user.vault.v1:` ‖ bytes `ContractInstanceId` của
  `MessageOrigin::WebApp`; origin khác `WebApp` bị từ chối. Mỗi website
  contract chỉ đọc được vault của chính nó.
- Browser (`apps/web`) tạo envelope
  `{v:1,kdf:{alg:"pbkdf2-sha256",iterations:310000,salt},cipher:{alg:"aes-256-gcm",nonce,ciphertext}}`
  từ passphrase (PBKDF2-SHA256 + AES-256-GCM qua WebCrypto), base64url toàn bộ
  rồi mới gửi delegate; seed/passphrase thô không rời browser. Payload chứa
  Ed25519 seed và device key seeds (nếu có).
- Website container dùng delegate (`VaultDelegate` client trong
  `packages/protocol/src/vault.ts`); dev loopback dùng localStorage cùng định
  dạng ciphertext. Đổi byte wasm delegate làm đổi delegate key → vault cũ
  không đọc lại được: coi artifact là frozen.

## 6. Chưa triển khai trong đợt này

Contract logic, SDK, vault delegate và web UI đã có; các lớp sau chưa nằm
trong repo:

- `apps/indexer` daemon thu thập event, verify, tính ranking và publish index
  (web hiện tự publish/đọc discovery index theo từng identity và publisher
  local được follow/cấu hình).
- `FreeMedia Keeper` (manifest tracking, shard health, republish, backup).
- CLI commands cho social flow.
- Multi-peer stress test và tuning cap thực tế trên nhiều Freenet peer.
