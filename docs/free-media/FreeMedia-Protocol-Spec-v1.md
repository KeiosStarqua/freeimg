# FreeMedia v1 — Decentralized attachment protocol (nguồn: Freecord, dùng cho Freeimg)
**Implementation specification | 2026-12-28 | Proposed, not yet implemented or security-audited**

## 0. Mission and acceptance

Implement a production-quality attachment subsystem that uses the Freenet network for storage and transport. Bản spec này copy từ Freecord; Freeimg dùng đường public image (reference trong URL fragment) thay cho River message state. Các phần nhắc River/Freecord chỉ là tham chiếu tích hợp gốc. Support public rooms, private rooms and DMs. File bytes, thumbnails and multipart records MUST NOT be stored in River for new v1 attachments. FreeMedia MUST preserve legacy attachment reads, support offline recipients, recover missing data when sufficient surviving material exists, and never silently downgrade private files to public ones.

MUST / MUST NOT are release gates; SHOULD is a recommended default with an explicit documented deviation. All sizes are bytes unless specified. Targets below are proposed engineering defaults, not measured Freenet guarantees. Treat local repo instructions, pinned versions and actual SDK APIs as authoritative where they differ; record any protocol changes in an ADR and update fixtures/docs together.

### Scope
- Freenet-native binary content contracts, manifest contracts, thumbnails, public/private reference codecs, encryption and key distribution, integrity checks.
- Resumable upload/download, redundancy, repair, verified persistence, optional always-on custodians, quotas and retention, UX, test harness and migration.
- No required cloud storage, API server, IPFS, relay, external CDN, analytics, blockchain or Freenet Core fork.
- No claim of permanent storage, global deletion, anonymity, perfect secrecy, guaranteed availability or independent replicas. A logged-in malicious endpoint/recipient can copy plaintext; all surviving copies can disappear. Private rooms/DMs require genuinely authenticated E2EE, not merely membership-based contract access.
- Full attachment support even when the sender goes offline **provided the network or a reachable custodian still has sufficient valid shards**. If every copy is lost, report unrecoverable. Do not conceal the limitation.

## 1. Discovery gate: verify the actual repository before coding

1. Read root and nested AGENTS.md, current README/docs, CI, lockfiles, River/Freecord contracts, web/native adapters, vault and DM code; do not restructure blindly.
2. User-supplied baseline (verify paths and values against HEAD): `app/main.mjs` multipart `part`, data URL and size limit, `app/model.mjs` resolveFile/attachment, `src/native.mjs` transport, `contracts/src/lib.rs` room max state and files rows. Existing user-reported limits are ~64,000 bytes/record, 54,000 data URL chars/part, 16 parts, 710,000 chars total, 512 KiB room images, 8,000 byte DM attachments, 6,000,000-byte room state.
3. Record node/version, Rust freenet-stdlib version, browser SDK version, actual GET/PUT response semantics, contract code retrieval, params, size limits, supported auth, wire format, delegate secret capabilities, node storage behavior, iframe CSP and standalone localhost behavior.
4. Inspect existing River public/private/DM authentication and encryption. Identify actual encrypted and signed fields, recipient identity binding, room membership/epoch authority, key rotation/revocation, device keys and history rules. Test whether an unauthorized node reading raw contract state can recover message content/key. Never assume the words “private room” imply E2EE.
5. Inspect upstream FreeHole (Freenet identifies it as encrypted file-transfer software). Reuse compatible, reviewed primitives only if licensing, threat model, addressing, and SDK compatibility work; document findings. Do not invent an API or let investigation replace implementation.
6. Spike: run at least two real local Freenet peers. PUT immutable binary bytes on A; GET them on B; verify exact bytes/key; reject tampered PUT/UPDATE; test reconnect; prove read from B without A's application running. Record command/output. Test SDK GET correlation and actual request limits. If no runtime available, deliver fixtures and an executable integration harness but explicitly mark real integration BLOCKED. Real network evidence is needed for release.
7. Write docs/free-media/adr-0001.md with findings, limitations, exact file locations, dependency versions and chosen crypto path.

Facts from upstream documentation (verify against pinned versions):
- State is binary and contracts define validity and merge semantics. Contract identity is derived from exact WASM and parameters, not automatically from state.
- The documented freenet 0.2.140 MAX_CONTRACT_STATE_SIZE is 50 MiB; verify installed node, SDK, message framing and validator constraints. Our object limits are much smaller.
- TypeScript SDK UI documentation warns that GET promise correlation is FIFO; serialize requests on that connection unless actual version proves correct independent correlation. PUT acknowledgment is not proof of durable remote replication.
- Nodes have hosting/disk limits and may evict data. Contract subscription and repeated GET are not contractual pinning or proof of copies.
- Delegates may store local secrets, but cross-device sync is not automatic. The local node and trusted UI/device are part of the endpoint trust boundary.

## 2. Architecture and code boundaries

```text
Freecord web/native UI + existing River identity / authenticated room messages
    | upload/download/status; no raw file state in River
FreeMedia client (codec, image preparation, vault, outbox, cache, RS, verifier)
    | narrow transport adapter, local Freenet API / delegate
    +--> immutable Blob Contract instances (binary data, parity, thumbnail)
    +--> immutable Manifest Contract instance (binary; encrypted for private)
    +--> immutable Key Envelope Bundle (fallback E2EE only)
    +--> optional custodian process (user-owned peer; opaque ciphertext)
River message state: signed v1 reference or E2EE descriptor; no file bytes.
```

Suggested mapping (adapt to existing monorepo, do not rewrite working features):
- contracts/media-object/: Rust immutable content contract; use one code artifact for all bounded object kinds.
- packages/media/: protocol.mjs, codec.mjs, crypto.mjs, key-provider.mjs, chunker.mjs, erasure.mjs, manifest.mjs, transport.mjs, upload.mjs, download.mjs, jobs.mjs, availability.mjs, cache.mjs, image.mjs, errors.mjs, policy.mjs.
- Existing app + native: attachment composer, renderer, River reference codec, vault/DM/room integration and migration.
- tools/media-custodian/: optional CLI/daemon with explicit config, own Freenet node adapter, encrypted/local object store, encrypted/authenticated control records as needed, resource budget. No separate mandatory central service.
- tests/media/: Rust, JS, interoperability vectors, real node harness, UI E2E, faults, benchmark.
- docs/free-media/: ADR, protocol, threat model, ops, migration, test report and benchmarks.

Use the existing JS modules/Rust stack and scripts; TypeScript signatures here are language-neutral interface contracts, not a demand to convert the repo. Keep code and all dependencies vendorable/bundled for Freenet CSP. Pin dependencies, review licenses and integrity, use mature crypto/RS implementations and test vectors. No homegrown AES, DH, HPKE, signature, KDF or finite-field implementation.

## 3. Default limits and configurable policy

| Setting | Default / hard v1 limit |
|---|---|
| Original image payload | 20 MiB max |
| Other permitted attachments | 100 MiB max; user/admin may lower |
| Data shard plaintext capacity | choose smallest of 32 KiB, 128 KiB, 512 KiB that can keep data shard count <= 8; otherwise 512 KiB |
| Max data shards per file | 200 |
| Max total shard objects (data + parity) | 250 |
| Redundancy | systematic Reed–Solomon stripes: up to 8 data + up to 2 parity; see §5 |
| Thumbnail | optional, <= 32 KiB encoded, max 512 px long edge |
| Plain canonical manifest | <= 256 KiB |
| Immutable state | <= 1 MiB including headers |
| Fallback envelope bundle | <= 512 KiB, 256 authorized devices maximum |
| Active transfers | up to 2 logical files; max 3 local prep tasks; wire concurrency initially 1 per connection |
| Max concurrent decode workers | 1 or device-tested limit |
| Max decoded image pixels | 40,000,000; width/height <= 16,384; check pre-decode when possible |
| Automatic download | thumbnail only on visible authorized messages (configurable; metered/offline disabled) |
| Default unpinned ciphertext cache | 512 MiB; cap by actual storage quota |
| Default sender retention | 30 days, opt-in extension/pin; pinned share explicit quota |
| Default custodian retention | explicit opt-in, default 30 days, 2 GiB quota, user configurable |
| Request deadline | initial 30s configurable based on actual SDK; max bounded retry |
| Retry | 1, 2, 4, 8, 16, 32s exponential backoff with full jitter; defer offline, terminal validation failures never retry blindly |
| Active probe cadence | daily with jitter; recent pending shares hourly if budget permits; no polling when offline |
| Local storage pressure | evict oldest unpinned complete items first; never silently evict pinned/active data |

These are upper bounds, not an entitlement: enforce min(app policy, room policy, transport capability, user budget). Check all length/count constraints before allocations, RS decode, crypto or network fan-out. Reject overflow and out-of-range indexes. Report unsupported MIME, size and wire correlation errors clearly.

## 4. Immutable content contract

Use a fixed compiled wasm and fixed protocol version. Each object has content commitment in immutable parameters.

Canonical parameters (binary exact wire definition, integers unsigned BE):
```
bytes[4] magic = ASCII "FMOB"
u8 version = 1
u8 kind = 1 shard | 2 manifest | 3 thumbnail | 4 key-envelope
u32 state_len
bytes[32] state_sha256
```
Total 42 bytes. State is exactly the bytes hashed. Reject unknown version/kind, zero length, trailing bytes, length mismatch and invalid kind-specific caps. Shard state <= 1 MiB; manifest state <= 256 KiB + 16-byte tag; thumbnail state <= 32 KiB + 16; envelope <= 512 KiB. Actual shard profile max is 16 + 524,288 + 16 = 524,320 bytes. Use SHA-256 for state commitment, Freenet's native key derivation for instance identity. Do not implement the Freenet derivation by guesswork: cross-check official SDK/node and golden vectors. Current upstream describes blake3(blake3(wasm) || params). A reference includes kind, length, hash and contract key; verifier recomputes expected key from allowlisted exact WASM/code hash and params before fetching.

Contract requirements:
- validate_state: exact hash and length, fixed canonical parameters, no secret access and no host IO.
- update/merge: identical valid full state is idempotent/no-op; reject different state, unrecognized delta, state corruption or mutation. A missing state may be set only by the actual allowed PUT semantics; verify SDK trait semantics in tests.
- summarize/delta: use hash/equality and documented merge API; do not return unbounded deltas or allow overwrite.
- Security proof target: for fixed params, two different accepted states imply SHA-256 collision; contract merges are deterministic and idempotent.
- Fetch accepts only allowlisted object-code identity, not arbitrary WASM supplied by an untrusted sender; verify parameters and state independently in client, including on retry, cache or repair.
- Publish/archive reproducibly built v1 wasm + hash in app bundles and custodian release; never overwrite or lose old versions. New compiled bytecode changes keys. Existing references keep their old code ID; support old known verifiers and exact artifacts for repair. Never silently substitute a new WASM to “repair” old keys.

### Reference codec

All binary structures below use deterministic CBOR (RFC 8949 deterministic encoding), explicit schema, definite lengths, no floats/tags/duplicate map keys, unsigned bounded numeric fields, byte strings for hashes/keys. Use audited codec library or existing well-tested serializer and canonical re-encode equality; reject extra fields for v1. Map keys shown as text are normative. JSON River visible envelope uses base64url without padding only for small refs/control fields; no data URLs. Key bytes are the SDK's actual contract instance 32-byte identifier; convert only at boundary to SDK's external representation. Record canonical encodings and cross-language fixtures.

```ts
type ObjectRef = {
  code: bytes32;      // Freenet code hash / release allowlist
  key: bytes32;       // native instance key
  kind: uint;         // 1..4
  len: uint;          // exact state bytes
  hash: bytes32;      // SHA-256(state)
};
```

## 5. Shard and erasure coding format

- Use cryptographic random `mediaId` (32 bytes) independent of plaintext, and for each private upload a new random 32-byte DEK. A “retry” means same immutable bytes, not re-encrypting with reused nonces. Changed content/metadata/audience requiring new ciphertext = new media ID + DEK + job.
- `B` is selected capacity from §3. Split processed original bytes into data shards of <= B bytes, pad each with zero bytes to B. `N = ceil(originalSize/B)`. Enforce 1..200; exact original length is stored in manifest (private: encrypted). Empty file rejected.
- Public profile: RS input = padded B bytes. Private profile: RS input = AES-GCM(padded B bytes) producing B+16 bytes. Every private data shard AEAD-authenticated before original reconstruction; RS works on ciphertext+tags and requires no key.
- Stripe order: contiguous data shards, k=min(8, remaining data count), m=min(2,k); use a systematic RS library with explicitly fixed GF(2^8) codec, matrix and generator flavor. Proposed interoperability profile: generator matrix derived from Vandermonde evaluation at 0..k+m-1 over GF(256) with primitive polynomial 0x11d, normalized by inverse of first k rows to identity; use mature compatible library, verify matrices and golden fixtures. If library uses other matrix/field, update protocol ID and fixtures before publishing; don't silently mix. Decode from any k valid distinct shard indexes. k=1,m=1 may have identical underlying data; wrapper prevents same object identity.
- Every data and parity object state = 16 bytes CSPRNG `salt` + encoded shard bytes (fixed stripe length). Distinct salts prevent identical object keys across copies without exposing file ID/index in public header. Salts are committed in manifest to regenerate byte-identical objects. No plaintext content hash or deterministic private ciphertext/dedup exposed on network.
- Each manifest stripe includes k/m, ordered data slots then parity slots, each containing `salt` and exact ObjectRef. Validate expected length, no duplicate object/slot or malformed index. Private parity is calculated from ciphertext and does not reveal plaintext from correct AEAD. Manifest and all ref metadata are encrypted for private mode. Public dedup is intentionally not implemented in v1.
- With 8+2 stripes, up to 2 missing/corrupt shard slots per full stripe are recoverable if the other 8 are valid. For 1+1, 1 missing is recoverable. Different keys do NOT prove independently placed replicas.
- Download order: fetch data slots first; only fetch as many additional parity slots as needed. Treat digest/key mismatch as missing/corrupt, never feed invalid bytes to RS. Reconstruct missing slots from k validated slots; prepend manifest salt, recompute exact hash/key, reject if mismatch. Verify every rebuilt shard before decrypting, displaying, or republishing.
- Repair can regenerate parity from valid data; verified surviving/recovered ciphertext can be PUT at the original exact keys. Manifest and optional envelope are intentionally small single objects; protect separately through exact backups on sender/custodians. RS alone does not protect a lost manifest.

## 6. Manifest, thumbnail and message formats

Manifest v1 (canonical CBOR map; schema all fields required except thumbnail):
```ts
type ManifestV1 = {
  v: 1; mode: "public" | "private";
  mediaId: bytes32; originalSize: uint; shardCapacity: uint;
  fileHash: bytes32; // SHA-256 of processed original; ONLY inside private encrypted manifest
  name: string; mime: string;
  width: uint | null; height: uint | null;
  rs: "fm-rs-gf256-v1";
  stripes: [{ k: uint; m: uint; slots: [{salt: bytes16; ref: ObjectRef}] }];
  thumbnail?: {ref: ObjectRef; mime: string; width: uint; height: uint; size: uint};
}
```
Bounds: filename <= 255 UTF-8 bytes; MIME allowlist, dimensions bounds; count derivable from original size; stripe order canonical; exact number of final shards; reference kind corresponds to field. Sum reconstructed sizes must equal expected padded length. Strip padding based on originalSize only after complete validation; compare whole-file hash before presenting original bytes.

Thumbnail is separate immutable binary object, no inline base64. For supported images create a bounded independently decoded thumbnail from preprocessed file; never publish private preview unencrypted. Use independent AEAD-derived key for private thumbnail. Optional thumbnail absence/failure must not block original. Avoid fetching/rendering before authorization and bounds checks. Missing thumbnail can be locally regenerated, but cannot be PUT under original key unless produced exact committed bytes. Cache original thumbnail on custodians too.

Descriptor V1 (canonical CBOR):
```ts
type Descriptor = {
  v:1; mode:"public"|"private"; mediaId:bytes32;
  bindingId:bytes32; conversationId:bytes; authorId:bytes; epoch:uint;
  manifest:ObjectRef; profile:"fm-public-v1"|"fm-aesgcm-v1";
  dek?:bytes32; // required PRIVATE ONLY, never serialized to public state
}
```
`bindingId` random 32 bytes allocated before publication; use as unique signed attachment/message binding and job idempotency token. Do not rely on unknown message ID computed after signing. Conversation ID and author ID are full canonical existing River identifiers (not display names or truncated hashes), bounded to supported sizes, and epoch is verified room membership epoch (public value 0 or actual policy epoch, DM uses authenticated device identity revision). Signed River message must bind descriptor (or fallback envelope reference) plus intended conversation and author and binding ID. Decode verifies mode, version, signature/authentication and scope before fetch. Public descriptor MUST NOT contain DEK. Private descriptor, manifest ref and file metadata MUST NOT appear in plaintext River record. Do not use one file key to share across rooms/audiences; copying to another room creates new media ID and ciphertext.

Public River record: small versioned reference inside current signed message schema:
```json
{"kind":"media","v":1,"binding":"<base64url>","descriptor":"<base64url canonical CBOR>"}
```
Private River record: carry canonical descriptor inside proven authenticated-E2EE message payload, OR use fallback §8 with an authenticated signed opaque bundle reference only. Exact nesting in existing River schema is adapter-specific. Measure real serialized UTF-8 bytes (including signature, room metadata, transport overhead) before write. Max reference record budget default 4 KiB excluding ordinary text and existing required overhead, and never exceed actual `max_message_size`. If room policy too small, fail clearly or use a reference-only message schema respecting verified auth. No bypass by splitting attachments across River.

## 7. Privacy threat model and cryptographic profile

Attackers: read/store/modify public contract state and traffic metadata; run malicious peer; replay old events, corrupt objects, substitute recipient key, withhold or evict data, send malformed media, abuse quotas; unauthorized former room participants; compromised local UI/extension/device (out of cryptographic confidentiality scope but mitigate). Local node, trusted browser origin, verified identity/key delegate and user's device are trusted endpoints. A recipient may copy decrypted files. Freenet object identifiers are not access control or secrets.

Requirements:
1. Confidentiality of private file content, thumbnail, manifest, name, MIME, exact original length/hash, dimensions and DEK to unauthorized network readers. Public room files are intentionally public; clearly label public sharing.
2. Authentic sender, verified recipients and conversation/audience binding. Contract hash verifies content, not sender identity; signed River context provides authentication.
3. Same upload immutable retries; unique key+nonce pairs across changed content and object kinds. Encrypt before any network write, log, or persistent browser storage. Store public contract bytes only after crypto complete.
4. Do not promise metadata anonymity: network observes object/request sizes, timing, access patterns, ciphertext relationships where revealed by public message or transport, membership/recipient count if existing protocol exposes it. Padding buckets reduce precision but do not eliminate leakage. No private plaintext dedup, EXIF leakage or public thumbnail.
5. Post-removal members cannot decrypt **new** attachments published using successfully refreshed and verified membership state that excludes them. Cannot revoke previous plaintext/keys or guarantee instant revocation across network partition. Fail closed when current authenticated roster/key state is missing, stale by policy, forked or unverified. No FS claim unless proven underlying group/DM key protocol provides it; HPKE to static device keys alone does NOT provide forward secrecy against later key compromise.
6. Never automatically “fallback” to public media (including local HTTP file server, remote URL, public attachment link, legacy base64, or unsecured DM).

### AEAD bytes (private profile fm-aesgcm-v1)

Use WebCrypto/SubtleCrypto or pinned vetted Rust crypto behind authenticated vault API. HKDF-SHA256 RFC 5869, AES-256-GCM with 96-bit nonce and 128-bit tag (ciphertext concatenated with tag). Generate CSPRNG DEK and mediaId. Derive independent AES-256 keys from DEK using salt=mediaId, info=ASCII "FreeMedia/v1/manifest", "FreeMedia/v1/data", "FreeMedia/v1/thumbnail" respectively, 32 bytes output.

Nonce = 4 zero bytes || uint64_be(object_index). Data index global 0..N-1; manifest and thumbnail index 0 each under different derived keys. Fixed nonces safe ONLY with fresh DEK/mediaId per job, each domain/index used exactly once for one plaintext, no overwrite. Persist exact encrypted job objects before PUT; on partial recovery if bytes cannot be recovered exactly, start new job with new DEK/mediaId. No crypto counter reuse on resume.

AAD = deterministic CBOR map:
```
{protocol:"FreeMedia",v:1,mediaId:bytes32,bindingId:bytes32,
 conversationId:bytes,authorId:bytes,epoch:uint,kind:"data"|"manifest"|"thumbnail",
 index:uint,plaintextLen:uint}
```
For data, plaintextLen=B; manifest and thumbnail length = ref.len - tag size. All AAD context fields derive from verified descriptor/metadata, not untrusted outer data; receiver rejects mismatch. Manifest encryption occurs after shard generation; no circular dependency on manifest key/hash in AAD. Encryption returns exactly len+16 bytes; manifest/thumbnail object state is AEAD output, shard state prepends random salt. RS input excludes salt, as above. Authenticated decryption failures are terminal for that object unless bytes recovered to committed hash; never display unauthenticated output. Before decryption verify object key, digest and length; enforce resource bounds on decrypted structures as well. Compare whole-file SHA-256 from authenticated manifest. For public mode same object integrity path without encryption.

## 8. Key transport, identity, membership and devices (mandatory)

### Preferred path: integrate existing verified River/Freecord E2EE
Implement a `ConversationSecurityProvider` which proves sender auth, participant/device keys, audience/epoch and actual encrypted payload access. Use existing key distribution and established group/DM protocol to carry the *whole private descriptor* including DEK (not merely protect a reference). A recipient must open message authentication, validate member/author/epoch and resolve conversation binding before using descriptor. Do not roll a second messaging protocol if this fully secures media. Add raw network capture tests showing plaintext/key unavailable to nonmember, and state-change tests for new devices/members. If existing crypto provides only signatures, encryption with shared public secrets, or stale member keys, it is NOT sufficient.

### Required alternative if preferred path is absent/inadequate
Implement authenticated per-device HPKE key envelopes using RFC 9180, through pinned maintained library. Proposed suite: DHKEM(X25519, HKDF-SHA256) / HKDF-SHA256 / AES-256-GCM; base mode + authentic sender signature over the actual envelope-bundle commitment in the signed River record. No unsigned HPKE base packets as identity proof. Enforce exact suite/version; do not reuse signing key material as X25519 secret. Test RFC vectors and tamper paths. If group membership authentication is absent, implement or integrate a signed authoritative membership/device mechanism **before** enabling private media.

- Each device has independent encryption keypair, private key in local protected vault/delegate; registered encryption public key carries full account identity, device ID, key ID, revision, capabilities and signature by verified account identity. Verify identity via existing trusted identity/invite mechanism with fingerprint verification and explicit key-change approval; do not trust arbitrary network directory keys or display names. Require proof of possession at enrollment via challenge encrypted to the device and signed/verified response. Protect replay with challenge expiry and one-use random challenge.
- Authoritative private room membership must come from authenticated existing state/commits. If implementing missing mechanism, single explicitly authorized room owner/admin signs canonical monotonic roster commits {roomId, epoch, previousCommitHash, complete sorted member/device fingerprints and status}; verify chain from trusted room identity, reject stale/replayed/conflicting commits, persist highest verified epoch/hash. Use audited MLS RFC 9420 if already practical for the architecture, not an ad hoc ratchet. DMs use mutually authenticated identity/device snapshots with monotonic revisions and verified key changes. If peer disagreement/fork cannot be resolved, disable send until fresh trustworthy resolution. Async network cannot prove global latest state; disclose this and never market instant revocation.
- Before publishing, refresh and verify roster and key freshness (default online fetch before private send, max 5 min since observed trusted snapshot, reject ambiguity/expired/known superseded epoch). Snapshot includes intended recipients and sender's authorized devices. Check again immediately before River commit; if changed, abort stale send, do not reuse ciphertext/key, create fresh audience-bound job. Persist snapshot hash in encrypted/control auth context. Never proceed if a required device has no trusted key or roster exceeds configured bound; fail with actionable UI.
- Fallback bundle: encrypted descriptor per authorized device via HPKE Seal. Use deterministic CBOR info/AAD binding protocol version, conversation ID, binding ID, full author ID, epoch, roster digest, recipient key ID and suite. Info = ASCII "FreeMedia/v1/hpke"; AAD = above canonical map. Each slot contains enc, ciphertext only (no plaintext device fingerprint). Recipient has a small bounded list of own local device keys, trial-decrypt slots using own key ID in AAD, accept at most one unique matching descriptor per key/context; limit 256 slots, max 512 KiB, verify signed sender record and bundle commitment BEFORE attempting decrypt. Randomly permute slots; recipient count still public, optionally pad to documented buckets (do not claim anonymity). Bundle contains v/suite/slots only and is immutable kind 4. River carries signed outer {v, kind:"media-private-envelope", bindingId, epoch, rosterDigest, bundleRef}; record authentication also binds conversation/author. Roster digest may reveal stable audience linkage; document leakage. Descriptor inside each slot must exactly match outer binding, trusted conversation/author/epoch and intended recipient controls; verify expired/revoked snapshot policy on receipt without losing legitimate historical access. A separate immutable outer bundle ref is not the private manifest ref. Store exact bundle bytes in repair caches.
- If using HPKE base mode, sender signature MUST cover canonical envelope reference including digest/key and message context; a malicious peer may encrypt to recipients but cannot impersonate a valid sender without signature. No device public keys from unauthenticated outer fields.
- Keep old keys for authorized history only according to policy; new members/devices do not get historical file keys by default. Optional explicitly authorized history transfer via existing E2EE/audited secure device transfer, not public contract state. Removed devices receive no new envelopes; sender key copies included only for authorized sender devices. Long-term static-key compromise can reveal archived envelopes; document and plan migration to audited ratchet/MLS if not present.
- Vault: prefer existing secure identity/vault or Freenet delegate secrets, validate actual access controls per origin/account. Browser fallback only if secure context and approved: nonextractable platform-backed keys where supported, encrypted IndexedDB outbox/vault keys, explicit device lock, authenticated encrypted export/import or existing secure backup. Never plaintext localStorage, query strings, data URLs, logs, crash dumps, devtools dumps, shared service worker or raw River contract state; no insecure “remember key” mode. Secrets released to UI only as needed under authenticated caller; check delegate policy, do not imply it protects a compromised authorized UI or host.
- Private persistence stores only opaque ciphertext shards/manifest/bundle plus encrypted local descriptor/job metadata; never plaintext thumbnails or file cache. Keep decrypted Blob only in memory until user saves or view closes; revoke object URLs; clear state on lock/logout; best-effort memory clearing does not guarantee erasure in JS. Backup key distribution separately from data availability: keys lost => unrecoverable even with bytes; do not put keys in custodian receipts/metadata.

## 9. Transport adapter and resumable transactions

```ts
interface MediaTransport {
  capabilities(): Promise<{maxObjectBytes:number, correlatedRequests:boolean, ...}>;
  deriveKey(codeId:Bytes,params:Bytes): Promise<Bytes>;
  putImmutable(ref:ObjectRef,params:Bytes,state:Bytes): Promise<PutEvidence>;
  get(ref:ObjectRef,signal?:AbortSignal): Promise<VerifiedObject>;
}
interface ConversationSecurityProvider {
  snapshot(conversation): Promise<AuthenticatedAudience>;
  seal(descriptor,audience): Promise<SignedMessagePayload>;
  open(verifiedRecord): Promise<Descriptor>;
  verifyCommitAudience(audience): Promise<void>;
}
interface FreeMedia {
  prepare(file, options): Promise<Job>;
  upload(jobId, signal?): Promise<MediaReference>;
  resume(jobId): Promise<MediaReference>;
  download(record, options, signal?): Promise<Blob>;
  thumbnail(record, signal?): Promise<Blob|null>;
  pin(record, policy): Promise<PinStatus>;
  unpin(mediaId): Promise<void>;
  probe(mediaId, options): Promise<AvailabilityReport>;
  repair(mediaId, options): Promise<RepairReport>;
  getStatus(mediaId): Promise<TransferStatus>;
}
```
API names are app interfaces, not Freenet SDK method names. Existing WebSocket/native bridge routes binary bytes; do not wrap large binary as JSON/base64 except where verified SDK wire unavoidably requires it (measure, do not store base64 in state). Use single queue/mutex for FIFO responses; on timeout/cancel with a possible late FIFO response, close/reset connection, reject correlated pending work, then reconnect. Never simply remove first pending request and reuse socket blindly. Cap connection count and bytes in-flight; only increase concurrency after real SDK correlation tests and node backpressure benchmarks. Separate preparation worker concurrency from network ops.

Upload durable state machine:
```
CREATED -> PREPARING -> SEALED -> OBJECTS_STAGED -> SHARDS_PUT
 -> THUMBNAIL_PUT (optional) -> MANIFEST_PUT -> ENVELOPE_PUT (if used)
 -> VERIFYING -> COMMIT_PENDING -> COMMITTED -> RETAINED
Any state -> PAUSED_OFFLINE | RETRY_WAIT | CANCELED | FAILED
```
- PREPARING: validate source, preprocess image, get authenticated audience, derive media and keys, allocate job and binding IDs. Reserve storage quota for full prepared material. For private fail before storing plaintext or publishing anything if crypto/identity unavailable.
- SEALED/OBJECTS_STAGED: stage immutable object bytes and descriptor sealed under local vault, all refs, exact wasm ID, salts, job phase and receipts; commit journal transaction before network writes. Each request idempotent by derived key. Do not expose draft keys/logs. If quota insufficient, reject or ask for user storage; do not publish partially recoverable job.
- Publish data and parity, verified optional thumbnail, manifest, then fallback bundle. Require all original data and planned parity ack or independently verified existing state before normal commit. Optional thumbnail omitted only by rebuilding manifest before it is sealed/published, otherwise record thumbnail failure and resume. Acks may be local acceptance only.
- VERIFYING: verified GET of every required object through actual SDK; check hash/key/length. A local/cache hit proves **local** bytes, not network availability. If an independently configured participating peer provides verified readback, record independent evidence. Initial normal policy requires successful local PUT/read verification and full retained sender material; enhanced custodian policy may additionally require one or more independent verified copies. User sees "Sent — local verified" vs "Independent readback verified"; never assert network durable from local ack. Respect explicit user policy requiring backup before send; otherwise keep commit pending.
- COMMIT_PENDING: revalidate audience and security, then append exactly one authenticated River message. Store exact signed message bytes or durable idempotency identity before sending. On unknown outcome query room for bindingId/full author/context; if it exists verify identical payload, transition COMMITTED; if absent, retry same authenticated record and use existing merge/dedup semantics. If history already pruned and outcome unknowable, mark ambiguous and require explicit safe recovery, no duplicate send guessing.
- COMMITTED: update reference index, retain exact ciphertext and code artifact according to policy, optionally distribute to authorized opt-in custodians. Manifest never precedes data publication, River never precedes required manifest+envelope.
- Cancellation: before commit stop new uploads, close unsafe pending connection, remove local unpinned orphan after TTL (default 24h), note previously published immutable ciphertext may remain on network. After commit cancel transfer only; it cannot unsend or erase network objects. If audience changed after any publish, abandon job without revealing descriptor, re-encrypt under new ID for new send.
- Resume from durable journal after process restart/browser reload, inspect verified ack/object keys; resend same exact state when needed. For private unseal only with unlocked authorized vault. Do not depend on original File still in browser memory.

Download:
1. Verify message author, room binding, signature and provider authorization; parse bounded descriptor.
2. Get manifest via cache or network; verify code/params/state before private decrypt; strict parse; check expected context/profile/id and all counts.
3. For visible authorized message fetch thumbnail only (validated hash+AEAD+decode; no raw HTML). Original fetch initiated by user or explicit policy.
4. Retrieve data shard slots with bounded progress and backoff; treat invalid/missing as missing; recover from parity as necessary, verify each reconstructed object and AEAD. Stream into bounded local temp/chunk store; never render partially authenticated images. On success compare whole file hash and size, then create Blob object URL or user-triggered download. Browser memory cap and worker/cancel strategy required; avoid giant string/base64.
5. Cache and retain authorized verified ciphertext; optionally repair with exact verified objects if configured, bounded budget and no unauthorized data promotion. Report manifest unavailable, key unavailable, corruption, insufficient shards and network timeout distinctly.

## 10. Actual data availability system

### A. Persisted local cache and retention
IndexedDB (or existing native disk store) tables: object{key,ref,params,bytes,lastAccess,size,retention,pinCount}; job{bindingId,phase,manifestRef,encryptedDescriptor,objectRefs,audienceDigest,receipts,retryAt,lastError}; mediaIndex{localId,conversationRefProtected,manifestRefProtected,refs,retentionUntil,priority,status}; observations{localId,objectKey,sourceLabel,result,verifiedAt,expiry}; custodian policy and pending repair jobs. Private index fields that reveal descriptor/membership/media file ID are vault-encrypted; random local IDs; underlying device metadata leakage documented. Transactions and crash recovery; schema version/migration; quota estimates before writes. No plaintext original or preview cache for private mode.

User controls: keep on this device / pin; unpin; retention; clear unpinned cache; export/import verified opaque ciphertext and immutable code artifact; optional encrypted authenticated descriptor/key backup via existing vault secure export. Enforce pin quota, warn before loss and never silently evict pins. Clearing unpinned objects reduces availability; local deletion not network deletion. Backup package has canonical manifest of stored ref commitments and version; verify on import, reject tampering and oversize. Custodian export contains no private content keys. If storage cannot be persisted (iframe/container policy, browser eviction), show reduced durability and do not claim pin survives; use native or explicitly trusted custodian.

### B. Independent custodians (opt-in, Freenet-native)
Implement CLI/headless mode or existing delegate/native runtime, executable on user-owned always-on machine with its own Freenet node, local persistent store and no mandatory vendor. A normal user device can also opt in as custodian while active. It needs:
- Explicit accepted offer identifying an authorized share scope and bytes/expiry. Use authenticated app control messages over Freenet, private scope encrypted via verified provider; no public directory of private attachments. Sender offers opaque exact object refs (manifest, bundle, thumbnail, data & parity), and optionally an encrypted custodian-only repair catalog of ref/salt/stripe mapping without DEK or original metadata. Treat even ciphertext custody as user-approved network/storage contribution. No arbitrary remote pin request.
- Fetch all offered blobs via verified transport; verify code/key/hash/length without DEK; store persistent exact bytes + params + pinned wasm; refuse unauthorized offers, excess quota, invalid format or expiration. Persist and restart job queue; provide list/status/release, manual repair and periodic scheduler commands.
- Signed, authenticated custody receipt binds offer ID, commitment to complete exact ref list, custodian device ID, bytes fulfilled, time, expiration and declared role. Never log private ref list to public systems. Receipts are claims by custodian and not cryptographic proof of retrievability or independent physical placement. Count distinct authenticated configured nodes/devices; distinguish same host/path when known, unknown independence otherwise. Independently verify readback where topology allows; note evidence scope clearly.
- When configured, periodically inspect local retained exact bytes and attempt verified Freenet GET with actual adapter. If missing or demonstrably bad, re-PUT original valid state at original key from local copy; use bounded budgets and jitter. No API for guaranteed pinning, direct node placement, global replication counts, or target-specific cache bypass unless proven on installed node. No fake "three copies" derived from three GETs or subscriptions. Keep one scheduler owner per device via durable mutex/job leases.
- Sender and receiver can repair too, but browser closed/sleep/offline means scheduler unavailable. Headless custodian is needed for unattended repairs; still no always-on guarantee. Support opt-in two independent configured custodians for stronger practical retention (default zero, explicitly configured). Implement full path including authenticated offer/accept/receipt/reject/release and actual CLI test; not just TODO.
- Custodian repair with all exact bytes works without key. With shard loss, authorized opaque repair catalog permits RS ciphertext reconstruction and verified exact republish, no clear manifest/DEK. Catalog reveals shard relationships to custodian; disclose; without catalog only copy/re-PUT repair possible. Custodians never receive private descriptor or file key.
- If all exact manifest/envelope copies gone and no corresponding descriptor/backups, cannot locate/reconstruct missing metadata solely from chunks. If too many losses in any stripe and no valid external copy, unrecoverable. No hidden server fallback.

### C. Availability evidence grading and health reports
Track per object, per media and per stripe:
- LOCAL_VERIFIED: exact validated local staged/cache bytes.
- PUT_ACCEPTED: last successful PUT result, scope unknown unless documented.
- FETCH_VERIFIED: validated GET; source unknown/local possible.
- REMOTE_VERIFIED: independent configured peer performed actual read+verification, with provenance/time; fresh peer test does not imply lasting replica.
- CUSTODY_REPORTED: signed unexpired custody receipt, claim only.
- DEGRADED: known missing/corrupt slots but >= k verified/recoverable per stripe; or missing optional preview.
- UNKNOWN: timeout, offline, stale observations, unprobed, unsupported remote proof.
- UNRECOVERABLE_OBSERVED: all reachable configured sources attempted within policy and fewer than k verified slots, or manifest/key irrecoverable; scope is current observed sources, not proof of universal loss.

Do not combine into misleading global availability percentages. Show last verification time, scope, local pin, custodian claims separately, observed recoverable stripes, missing metadata/key, next attempt. A receipt does not raise verified count without corresponding fresh evidence. A cached GET is not a remote probe. Probe budget default 50 MiB/day/device, repair default 100 MiB/day/device, configurable; prioritize active pending sends/thumbnails, no floods. Rotate sampling over retained objects; full local verification on pin and scheduled deep check; distinguish sample verification from full check. Avoid user-tracking telemetry; collect local aggregate metrics only unless explicitly opted in.

### D. Fault handling and repair workflow
On timeout use backoff, don't treat as proof deleted. Try local verified cache, standard network GET, authorized custodian repair request; each has independent timeout and bounded attempts. Reconstruct from verified k slots; republish missing objects exact bytes. Metadata restored from local/custodian backup first. Re-GET after repair, record source scope. For corrupt cache invalidate/quarantine without leaking content, fetch other sources. If repair cannot restore, user can provide matching original opaque export or (if same job still has reproducible sealed bytes) original local exact object set. A newly encoded/encrypted original is a NEW media reference, not a repair. Offer resend as a new attachment. Do not fabricate data.

## 11. Browser/UI and abuse protection

- UI composer: show format, processed size, original/optimized choice, target visibility, availability policy; progress by verified bytes/phase, pause/resume/retry/cancel, storage error and encrypted/private indicator only after actual security provider validated. Never promise all private text is E2EE merely because files are encrypted.
- Images: default privacy preserving re-encode supported raster formats and strip EXIF/GPS/ICC/comment metadata except explicitly necessary safe rendering data; verify output metadata. User opt-in "send original as file" warns original metadata may be visible to recipients. MIME sniff bytes; don't trust filename/mime provided by HTML. SVG/HTML/script/executable and active formats not inline rendered; safe download as attachment, explicit consent for generic files or reject per policy. Bound image dimensions/decode CPU, worker use, oversized GIF animation policy. Escape filenames, no untrusted innerHTML, sanitize paths. No auto-opening.
- Renderer: placeholder -> authorized thumbnail -> click original; download validated Blob, revoke URL on unmount/lock/room change; CSP allow only necessary blob: image rendering, no broad unsafe-inline/eval or arbitrary network origin exceptions. Test legitimate sandbox iframe and direct localhost contract-origin modes supported by repo; secure-context feature detection, no disabling browser sandbox, no cross-origin vault sharing or privilege escalation. Handle storage/crypto unavailable fail closed for private media.
- UX labels: "Uploaded", "Local copy retained", "Independent peer verified at …", "Backup claimed by …", "Repairing", "File unavailable right now", "Key unavailable", "Cannot recover from available copies". Do not use "permanently stored", "deleted everywhere" or falsely mark encrypted.
- Inbound resource defenses: validate canonical sizes, counts, allowlisted code, sender auth and membership before reads; no network-triggered unsolicited download/pin/repair, opt-in quotas, cancellation, memory/disk limits; preview only visible approved messages; per-author/per-room rate limits, no repeated retries on malicious inputs. Never automatically upload user files from arbitrary message content.
- Session: keep local native bridge loopback and existing authorization; validate web origin and account scope; prevent hostile site invoking vault, upload or pin APIs. Use current Freenet SDK integration with minimal CSP permissions. No secret data in logs, metrics, filenames of private cache or errors.

## 12. Backward compatibility and rollout

- Preserve legacy Base64/multipart/history reads and rendering within existing bounds, with robust sanitization; never reinterpret old attachments as v1 without explicit re-upload. Existing histories do not gain retroactive encryption; surface honest privacy mode.
- New writer: v1 for room and DM once capability validated. Public may be feature-gated during testing; private/DM v1 enable ONLY after privacy and availability tests pass. Do not silently fall back to legacy insecure data URL or private plaintext.
- Existing room contracts may require schema changes to accept small media references; if so keep state migration/merge/idempotency semantics, test mixed clients. Prefer supported versioned signed message subtype and no room state bloat. Unknown client shows graceful "Unsupported attachment (update client)" if feasible; don't break text and room sync.
- Store actual v1 code artifacts immutable and persist allowlist for older upload repair. Protocol upgrades add version/profile and new code ID, never change bytes under old IDs; migration strategy and rollback preserve readers/jobs.
- Config feature flags, release notes, docs explaining availability/privacy limits, no production deployments or external public upload without user authorization. Use synthetic fixture files on local test networks.

## 13. Implementation sequence (no phase counts as done without evidence)

P0: Repo audit + SDK smoke/real local network + ADR and protocol vectors.
P1: Immutable object Rust contract, exact parameters/key/hash semantics, reproducible WASM, app transport adapter, tests.
P2: CBOR schema, limits, RS codec golden fixtures, image preprocessing, public full pipeline with River reference, lazy load; legacy reads.
P3: Crypto module, private manifest/thumbnail/data, authenticated security provider and private/DM envelopes, identity/roster/device flow if needed, raw network confidentiality and tamper tests. Keep private disabled until passing.
P4: Durable journal + cache/pinning/outbox, resumable state machine + idempotent River commit, download/recovery/repair using parity and exact keys.
P5: Custodian headless runtime, opt-in authenticated control, persisted custody/repair, evidence grading and availability UI, budget controls; no fake pin/replication claims.
P6: Multi-peer integration and browser E2E, security review, quota/fault injection, benchmark, docs, migration, CI. Enable v1 only with evidence; report barriers.
P7: Run complete tests, fix failures, run again. Deliver actual working feature, not design scaffolding, TODOs, mock-only integration or “phase 1 done”. Protect unrelated user changes.

## 14. Mandatory test matrix

Use synthetic data only. Include exact commands, pinned tools and artifacts in docs/free-media/test-report.md. Run native Rust/JS, real WASM validator and browser E2E; integrations against pinned real nodes (not only mocks).

| ID | Scenario | Pass condition |
|---|---|---|
| T01 | Blob contract create same bytes twice | exact same key; valid identical replay |
| T02 | Same params with different bytes/length, malformed params, wrong code | rejected; no mutation |
| T03 | Golden CBOR/params/key/AAD/HKDF/AES-GCM/HPKE/RS fixtures | Rust/native/web agree; official RFC vectors verified where applicable |
| T04 | Public room send 1 B generic, 512 KiB, 3 MiB, 20 MiB image; 100 MiB allowed file | exact verified processed bytes; one small River record each; no part rows; correct UI |
| T05 | Private + DM images above 512 KiB including 20 MiB | authorized recipients decode; no raw key/filename/hash/thumbnail in state, traffic application payloads, logs or persistent plaintext cache |
| T06 | Unauthorized node with raw room, manifest, chunk, parity, envelope states | can't decrypt; no plaintext secret or private metadata; network access pattern limitations documented |
| T07 | Wrong key/device, forged key registration, tampered message/bundle/AAD/membership | rejected before use; no plaintext rendered; no network side effects from invalid messages |
| T08 | Member removed; epoch advanced; new member/device | fresh upload inaccessible to removed key; old content limitations explicit; new member no legacy keys by default; stale/forked roster blocks send |
| T09 | Swap chunk/manifest across rooms/messages, replay/duplicate slots | verification failure (except valid idempotent same job) |
| T10 | Kill process after each upload stage/PUT ack, then restart | resumes same exact refs, never duplicate River message or reuse nonce for changed plaintext |
| T11 | Drop 1 and 2 shards in 8+2 stripe; corrupt slot | reconstruct byte-identical state and file; republish same keys; verify on another peer |
| T12 | Drop 3 slots in 8+2 with no copies | bounded retries; honest degraded/unrecoverable-observed; no fake output |
| T13 | k=1 stripe and missing data | parity+salt restore exact key/hash; source independence never inferred |
| T14 | Lose manifest or envelope on network but custodian retains it | exact restore, authorized read; missing all metadata copies reports unrecoverable |
| T15 | Sender app and node stop; independently warmed or custodian peer remains | fresh recipient GET verifies file while sender offline; distinguish network cache/custodian evidence |
| T16 | Recipient offline at upload; sender offline later | delayed authorized fetch if copies available; honest state if absent |
| T17 | Custodian restart + disk/network pressure/expiry/quota | persistent queue and exact bytes restored; explicit receipt/expiry; no pin overwrites |
| T18 | Late FIFO GET response after cancel/timeouts/reconnect | no response delivered to wrong request; no swapped file/render |
| T19 | Sparse oversized manifest, compressed bomb, HTML/SVG/polyglot, path traversal, malicious file name | bounded resources, sanitized output/no script; safe failure |
| T20 | Quota exhaustion, blocked IndexedDB, blocked crypto, iframe CSP, localhost origin | safe error, no insecure fallback; public mode according to policy |
| T21 | Cache hit/miss/corruption, manual pin/unpin/cache clear, export/import | reliable refs, quota and verified evidence, private bytes encrypted, tampered backup rejected |
| T22 | Legacy room and DM images, multiple versions, text messages, history pruning | old readers unaffected and new file ref unaffected by part-row pruning while message ref remains |
| T23 | Fallback HPKE device enrollment, membership replay, missing key, recipient cap | validated trusted keys/roster; future revocation and no unauthorized decrypt; oversized error |
| T24 | Unknown wasm code hash, payload descriptor with no supported version | no execution/trust of unapproved code; clear unsupported state |
| T25 | Sender public/private repeated same content | different private media IDs, ciphertext/keys; no cross-room dedup/leak; retries only exact bytes |
| T26 | Actual mixed local topology, forced missing/corrupt cache or isolated peers | reproducible recovery where k survive; no claim to simulate more network replication than tested |
| T27 | Abuse: many unauthorized offers, repeated probes, malicious refs | rate/quota/cancel defenses; no unbounded GET or storage |
| T28 | Key backup/recovery or user-device lock/logout | authorized recover only; key absent distinct from data absent; UI no plaintext cache/preview after lock |
| T29 | Large message limit changed to e.g. 1,000 bytes | respects actual signed record size; sends if fits otherwise clear refusal, no new multipart records |
| T30 | Cryptographic and privacy regression raw network capture with published manifests/shards and signed records, including logs | no DEK/plain private descriptor/content/preview metadata; attacker attempts fail; record known traffic leaks separately |

Real peer test setup minimum 3 independently configured local peers and separate data roots; prefer 5 for sender/custodian/recipient/topology/faults. Never claim that separate dirs on one host model physical independence. Isolate test network from public network; seed only synthetic blobs. Record how loss was injected (test adapter vs actual node cache eviction), cold cache and sender shutdown evidence. If actual eviction is impossible via supported APIs, explicitly mark that case simulated and test real offline GET separately. CI must run deterministic unit/contract/codec tests; add reproducible opt-in real-node E2E command and automated available environment job. Never mark skipped tests PASS.

## 15. Benchmark and release gates

Collect timings/bytes for 32 KiB, 512 KiB, 3 MiB, 10 MiB, 20 MiB image and 100 MiB allowed file: process/encrypt/RS time, stage, PUT/readback, commit, thumbnail first paint, original verified download, repair, request count, payload vs metadata/parity overhead, River JSON size, peak memory, cache usage, retry count and failure class. Compare old 512 KiB path vs new same-size attachment. Test native and real browser, hot/cold caches and network latency/loss. RS 8+2 nominal overhead ~25% for full stripes, more for short stripes and padding, before metadata and AEAD; measure actual costs. Do not promise throughput without measurements.

Release gates:
- All applicable T01–T30 pass, or explicit blocked/not-run with feature disabled where gate is required. Rust/WASM and JS tests, lint/build, actual node smoke, privacy tests and real browser/DM E2E pass. No placeholder security/availability implementations, unreviewed crypto, unsafe silent fallback, unresolved critical/high findings or ignored failures.
- River state adds only bounded message reference (and necessary authenticated control metadata if key protocol requires it), not image/blob payload. New 20 MiB private/public image supported, 100 MiB approved generic attachment supported within policy, history/DM supported.
- End-to-end integrity, data/manifest/thumbnail encryption, recipient authenticity, vault handling, epoch changes and closed-loop availability recovery demonstrated by executable tests.
- Real sender-offline availability demonstrated with retained reachable copies; correct failure when insufficient data, no fabricated durable promise.
- User/ops docs explain encryption scope, traffic metadata, custody, eviction, backups, keys, cancellation and inability to force network deletion.
- Report actual commands and results, remaining risks/limitations, changed paths, artifact code hashes, config defaults and migration/rollback. A credible security review of key lifecycle and origin boundary is required before production privacy claim; distinguish repo test coverage from external audit.

## 16. References (primary; checked for design, verify exact pinned APIs)

- Freenet contracts and merge semantics: https://freenet.org/build/manual/components/contracts/
- Contract identity and reproducible upgrade guidance: https://freenet.org/build/manual/upgrading-contracts/
- Parameters/content commitment: https://freenet.org/build/manual/glossary/
- UI/SDK and FIFO caution: https://freenet.org/build/manual/components/ui/
- SDK API: https://freenet.org/build/manual/typescript-sdk/
- Freenet resource limits/eviction: https://freenet.org/configuration/
- Delegates and local secrets: https://freenet.org/build/manual/components/delegates/
- Documented 50 MiB constant (version-specific): https://docs.rs/freenet/latest/freenet/dev_tool/constant.MAX_CONTRACT_STATE_SIZE.html
- FreeHole prior art (Freenet release): https://freenet.org/about/news/freenet-1-0/
- HPKE RFC 9180: https://www.rfc-editor.org/rfc/rfc9180
- MLS RFC 9420: https://www.rfc-editor.org/rfc/rfc9420
- HKDF RFC 5869: https://www.rfc-editor.org/rfc/rfc5869
- Deterministic CBOR RFC 8949: https://www.rfc-editor.org/rfc/rfc8949
- AES-GCM NIST SP 800-38D: https://csrc.nist.gov/pubs/sp/800/38/d/final

**Status:** This is a proposed implementation specification based on the user's reported Freecord code structure and upstream documentation. No Freecord source checkout is available in this workspace; no code has been changed, no WASM/SDK integration or privacy test has been run. P0 discovery and security review are mandatory.
