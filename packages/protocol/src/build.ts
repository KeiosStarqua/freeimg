// Signed state and record builders for every Freeimg social contract kind.
import { canonicalBytes, hasOwn } from './canonical.ts'
import {
  PREKEY_BUNDLE_MESSAGE_ID,
  encodePrekeyBundle,
  encryptPrivateMessage,
  sealPrivateCollection,
  signPayload,
  signState,
  validatePrekeyBundle,
  type KeyPair,
  type PrekeyBundle,
} from './crypto.ts'
import { ProtocolError } from './errors.ts'
import {
  SIGNATURE_DOMAINS,
  TAGS,
  parseParams,
  randomId,
  socialShard,
  type DecodedParams,
} from './params.ts'
import {
  mergeRecordLogs,
  parseAndValidateState,
  validateRecordLog,
} from './schema.ts'

type Obj = Record<string, unknown>

function finishState(p: DecodedParams, unsigned: Obj, key: KeyPair, domain: string): Obj {
  const signed = signState(unsigned, key.secretKey, domain) as Obj
  parseAndValidateState(p, canonicalBytes(signed))
  return signed
}

function assertRecord(p: DecodedParams, record: Obj): Obj {
  validateRecordLog(p, { version: 1, kind: p.kind, records: [record] })
  return record
}

export function signRecord(record: Obj, key: KeyPair, domain: string): Obj {
  const sig = signPayload(key.secretKey, domain, record)
  return { ...record, signature: sig }
}

// ---- identity ----

export interface DeviceGrant {
  key: string
  proof: string
}

export function makeDeviceGrant(
  rootSecretKey: Uint8Array,
  rootPublicKey: string,
  devicePublicKey: string,
  epoch = 0,
): DeviceGrant {
  return {
    key: devicePublicKey,
    proof: signPayload(rootSecretKey, SIGNATURE_DOMAINS.identityDevice, {
      identity: rootPublicKey,
      device: devicePublicKey,
      epoch,
    }),
  }
}

export interface IdentityInput {
  username: string
  displayName?: string
  bio?: string
  links?: string[]
  avatar?: Obj
  banner?: Obj
  devices?: DeviceGrant[]
  deviceEpoch?: number
  revision?: number
  signer?: string
}

export function buildIdentityState(pParams: Uint8Array, input: IdentityInput, key: KeyPair): Obj {
  const p = parseParams(pParams)
  if (p.kind !== 'identity') throw new ProtocolError('INVALID', 'Expected identity params')
  const root = p.args[0]
  const devices = [...(input.devices ?? [])].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
  const signer = input.signer ?? root
  const unsigned: Obj = {
    version: 1,
    publicKey: root,
    username: input.username,
    displayName: input.displayName ?? '',
    bio: input.bio ?? '',
    links: input.links ?? [],
    devices,
    deviceEpoch: input.deviceEpoch ?? 0,
    signer,
    revision: input.revision ?? 1,
  }
  if (input.avatar !== undefined) unsigned.avatar = input.avatar
  if (input.banner !== undefined) unsigned.banner = input.banner
  return finishState(p, unsigned, key, TAGS.identity)
}

// ---- post ----

export interface MediaItemInput {
  id?: string
  reference: Obj
  kind?: 'image' | 'gif' | 'video'
  width: number
  height: number
  caption?: string
  altText?: string
}

export interface PostInput {
  title: string
  description?: string
  tags?: string[]
  items: MediaItemInput[]
  visibility?: 'public' | 'unlisted'
  status?: 'active' | 'deleted'
  contentWarning?: string
  createdAt?: number
  updatedAt?: number
  revision?: number
}

export function normalizeTags(tags: string[] = []): string[] {
  return [...new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean))].sort()
}

export function buildPostState(pParams: Uint8Array, input: PostInput, key: KeyPair): Obj {
  const p = parseParams(pParams)
  if (p.kind !== 'post') throw new ProtocolError('INVALID', 'Expected post params')
  const [authorId, postId] = p.args
  const created = input.createdAt ?? Date.now()
  const items = input.items.map((it) => {
    const out: Obj = {
      id: it.id ?? randomId(8),
      reference: it.reference,
      kind: it.kind ?? 'image',
      width: it.width,
      height: it.height,
    }
    if (it.caption !== undefined) out.caption = it.caption
    if (it.altText !== undefined) out.altText = it.altText
    return out
  })
  const unsigned: Obj = {
    version: 1,
    postId,
    authorId,
    title: input.title,
    description: input.description ?? '',
    tags: normalizeTags(input.tags),
    items,
    visibility: input.visibility ?? 'public',
    status: input.status ?? 'active',
    createdAt: created,
    updatedAt: input.updatedAt ?? created,
    revision: input.revision ?? 1,
  }
  if (input.contentWarning !== undefined) unsigned.contentWarning = input.contentWarning
  return finishState(p, unsigned, key, TAGS.post)
}

export function editPostState(pParams: Uint8Array, previous: Obj, changes: Partial<PostInput>, key: KeyPair): Obj {
  const now = Date.now()
  const next: PostInput = {
    title: (changes.title ?? previous.title) as string,
    description: (changes.description ?? previous.description) as string,
    tags: (changes.tags ?? previous.tags) as string[],
    items: (changes.items ?? previous.items) as MediaItemInput[],
    visibility: (changes.visibility ?? previous.visibility) as 'public' | 'unlisted',
    status: (changes.status ?? previous.status) as 'active' | 'deleted',
    createdAt: previous.createdAt as number,
    updatedAt: changes.updatedAt ?? Math.max(now, previous.updatedAt as number),
    revision: (previous.revision as number) + 1,
  }
  if (changes.contentWarning !== undefined) next.contentWarning = changes.contentWarning
  else if (hasOwn(previous, 'contentWarning')) next.contentWarning = previous.contentWarning as string
  return buildPostState(pParams, next, key)
}

export function deletePostState(pParams: Uint8Array, previous: Obj, key: KeyPair): Obj {
  return editPostState(pParams, previous, { status: 'deleted' }, key)
}

// ---- collection ----

export interface CollectionEntryInput {
  postId: string
  addedAt: number
  position: string
}

export interface CollectionInput {
  name?: string
  description?: string
  visibility?: 'public' | 'unlisted' | 'private'
  /** Plaintext entries for public/unlisted; arbitrary encrypted payload entries for private. */
  entries?: unknown[]
  revision?: number
  createdAt?: number
}

export function buildCollectionState(pParams: Uint8Array, input: CollectionInput, key: KeyPair): Obj {
  const p = parseParams(pParams)
  if (p.kind !== 'collection') throw new ProtocolError('INVALID', 'Expected collection params')
  const [owner, collectionId] = p.args
  const visibility = input.visibility ?? 'public'
  const rawEntries = [...(input.entries ?? [])]
  const entries =
    visibility === 'private'
      ? rawEntries
      : rawEntries.sort((a: any, b: any) =>
          a.position < b.position
            ? -1
            : a.position > b.position
              ? 1
              : a.postId < b.postId
                ? -1
                : a.postId > b.postId
                  ? 1
                  : 0,
        )
  const unsigned: Obj = {
    version: 1,
    collectionId,
    owner,
    name: visibility === 'private' ? '' : (input.name ?? ''),
    visibility,
    entries: visibility === 'private' ? [] : entries,
    revision: input.revision ?? 1,
  }
  if (input.description !== undefined && visibility !== 'private') unsigned.description = input.description
  if (visibility === 'private') {
    unsigned.encrypted = sealPrivateCollection(key.secretKey, owner, collectionId, {
      name: input.name ?? '',
      ...(input.description !== undefined ? { description: input.description } : {}),
      entries,
    })
  }
  return finishState(p, unsigned, key, TAGS.collection)
}

// ---- release registry ----

export interface ReleaseInput {
  currentVersion: number
  wasmHash: string
  migrations?: { from: number; to: number; wasmHash: string }[]
  revision?: number
}

export function buildReleaseState(pParams: Uint8Array, input: ReleaseInput, key: KeyPair): Obj {
  const p = parseParams(pParams)
  if (p.kind !== 'release') throw new ProtocolError('INVALID', 'Expected release params')
  const [protocol, authority] = p.args
  const migrations = [...(input.migrations ?? [])].sort((a, b) => a.from - b.from)
  return finishState(
    p,
    {
      version: 1,
      protocol,
      authority,
      currentVersion: input.currentVersion,
      wasmHash: input.wasmHash,
      migrations,
      revision: input.revision ?? 1,
    },
    key,
    TAGS.release,
  )
}

// ---- discovery index ----

export interface DiscoveryEntryInput {
  postId: string
  authorId: string
  title: string
  tags: string[]
  thumbnail?: Obj
  createdAt: number
  postRevision: number
  scoreEstimate: number
}

export interface DiscoveryInput {
  entries: DiscoveryEntryInput[]
  revision?: number
}

export function buildDiscoveryState(pParams: Uint8Array, input: DiscoveryInput, key: KeyPair): Obj {
  const p = parseParams(pParams)
  if (p.kind !== 'discovery') throw new ProtocolError('INVALID', 'Expected discovery params')
  const [index, publisher, bucket, shard] = p.args
  const entries = [...input.entries]
    .map((e) => {
      const out: Obj = {
        postId: e.postId,
        authorId: e.authorId,
        title: e.title,
        tags: normalizeTags(e.tags),
        createdAt: e.createdAt,
        postRevision: e.postRevision,
        scoreEstimate: e.scoreEstimate,
      }
      if (e.thumbnail !== undefined) out.thumbnail = e.thumbnail
      return out
    })
    .sort((a, b) => {
      const ka = `${a.authorId}/${a.postId}`
      const kb = `${b.authorId}/${b.postId}`
      return ka < kb ? -1 : ka > kb ? 1 : 0
    })
  return finishState(
    p,
    { version: 1, index, publisher, bucket, shard, entries, revision: input.revision ?? 1 },
    key,
    TAGS.discovery,
  )
}

// ---- record-log builders ----

export interface PublicFeedEntryInput {
  postId: string
  authorId?: string
  title: string
  tags: string[]
  thumbnail?: Obj
  createdAt: number
  postRevision: number
  deleted?: boolean
  revision?: number
}

export function buildPublicFeedRecord(pParams: Uint8Array, input: PublicFeedEntryInput, key: KeyPair): Obj {
  const p = parseParams(pParams)
  if (p.kind !== 'public-feed') throw new ProtocolError('INVALID', 'Expected public-feed params')
  const [day, shard] = p.args
  const record: Obj = {
    day,
    shard,
    postId: input.postId,
    authorId: input.authorId ?? key.publicKeyHex,
    title: input.title,
    tags: normalizeTags(input.tags),
    createdAt: input.createdAt,
    postRevision: input.postRevision,
    deleted: input.deleted ?? false,
    revision: input.revision ?? 1,
  }
  if (input.thumbnail !== undefined) record.thumbnail = input.thumbnail
  const signed = signRecord(record, key, SIGNATURE_DOMAINS.publicFeedEntry)
  return assertRecord(p, signed)
}

export interface JournalInput {
  eventId?: string
  type: 'post.created' | 'post.updated' | 'post.deleted' | 'comment.created' | 'collection.updated'
  target: string
  timestamp?: number
  sequence: number
}

export function buildJournalEntry(pParams: Uint8Array, input: JournalInput, key: KeyPair): Obj {
  const p = parseParams(pParams)
  if (p.kind !== 'journal') throw new ProtocolError('INVALID', 'Expected journal params')
  const authorId = p.args[0]
  const record = signRecord(
    {
      authorId,
      eventId: input.eventId ?? randomId(),
      type: input.type,
      target: input.target,
      timestamp: input.timestamp ?? Date.now(),
      sequence: input.sequence,
    },
    key,
    SIGNATURE_DOMAINS.journalEntry,
  )
  return assertRecord(p, record)
}

export function buildHandleClaim(pParams: Uint8Array, input: { owner?: string; revision?: number } = {}, key: KeyPair): Obj {
  const p = parseParams(pParams)
  if (p.kind !== 'handle') throw new ProtocolError('INVALID', 'Expected handle params')
  const handle = p.args[0]
  const owner = input.owner ?? key.publicKeyHex
  const record = signRecord(
    { handle, owner, identityId: owner, revision: input.revision ?? 1 },
    key,
    SIGNATURE_DOMAINS.handleClaim,
  )
  return assertRecord(p, record)
}

export interface CommentInput {
  commentId?: string
  postId: string
  authorId?: string
  parentId?: string
  content: string
  attachment?: Obj
  revision?: number
  createdAt?: number
  updatedAt?: number
  deleted?: boolean
}

export function buildCommentRecord(pParams: Uint8Array, input: CommentInput, key: KeyPair): Obj {
  const p = parseParams(pParams)
  if (p.kind !== 'comment') throw new ProtocolError('INVALID', 'Expected comment params')
  if (input.postId !== p.args[0]) throw new ProtocolError('INVALID', 'Comment postId does not match page params')
  const authorId = input.authorId ?? key.publicKeyHex
  const deleted = input.deleted ?? false
  const record: Obj = {
    commentId: input.commentId ?? randomId(),
    postId: input.postId,
    authorId,
    content: deleted ? '' : input.content,
    revision: input.revision ?? 1,
    createdAt: input.createdAt ?? Date.now(),
    deleted,
  }
  if (input.parentId !== undefined) record.parentId = input.parentId
  if (input.attachment !== undefined) record.attachment = input.attachment
  if (input.updatedAt !== undefined) record.updatedAt = input.updatedAt
  const signed = signRecord(record, key, SIGNATURE_DOMAINS.comment)
  return assertRecord(p, signed)
}

export interface VoteInput {
  targetId: string
  value: -1 | 0 | 1
  revision?: number
}

export function buildVoteRecord(pParams: Uint8Array, input: VoteInput, key: KeyPair): Obj {
  const p = parseParams(pParams)
  if (p.kind !== 'vote') throw new ProtocolError('INVALID', 'Expected vote params')
  if (input.targetId !== p.args[0]) throw new ProtocolError('INVALID', 'Vote targetId does not match bucket params')
  const record = signRecord(
    {
      targetId: input.targetId,
      voterId: key.publicKeyHex,
      value: input.value,
      revision: input.revision ?? 1,
    },
    key,
    SIGNATURE_DOMAINS.vote,
  )
  return assertRecord(p, record)
}

export interface ViewInput {
  viewId?: string
  postId?: string
  viewedAt?: number
  revision?: number
}

export function buildViewRecord(pParams: Uint8Array, input: ViewInput = {}, key: KeyPair): Obj {
  const p = parseParams(pParams)
  if (p.kind !== 'view') throw new ProtocolError('INVALID', 'Expected view params')
  if (input.postId !== undefined && input.postId !== p.args[0])
    throw new ProtocolError('INVALID', 'View postId does not match page params')
  const record = signRecord(
    {
      viewId: input.viewId ?? randomId(),
      postId: p.args[0],
      viewerId: key.publicKeyHex,
      viewedAt: input.viewedAt ?? Date.now(),
      epoch: p.args[1],
      shard: p.args[2],
      segment: p.args[3],
      revision: input.revision ?? 1,
    },
    key,
    SIGNATURE_DOMAINS.view,
  )
  return assertRecord(p, record)
}

export interface SocialEdgeInput {
  relation?: 'follow' | 'block' | 'mute'
  targetType: 'user' | 'tag'
  targetId: string
  active: boolean
  revision?: number
}

export function buildSocialEdgeRecord(pParams: Uint8Array, input: SocialEdgeInput, key: KeyPair): Obj {
  const p = parseParams(pParams)
  if (p.kind !== 'social') throw new ProtocolError('INVALID', 'Expected social params')
  const userId = p.args[0]
  const relation = input.relation ?? 'follow'
  if (p.args[1] !== socialShard(input.targetType, input.targetId, relation))
    throw new ProtocolError('INVALID', 'Social edge target does not match shard params')
  const record = signRecord(
    {
      userId,
      relation,
      targetType: input.targetType,
      targetId: input.targetId,
      active: input.active,
      revision: input.revision ?? 1,
    },
    key,
    SIGNATURE_DOMAINS.socialEdge,
  )
  return assertRecord(p, record)
}

export interface NotificationInput {
  eventId?: string
  recipientId: string
  type: 'comment' | 'reply' | 'mention' | 'follow' | 'message'
  targetId: string
  createdAt?: number
  revision?: number
}

export function buildNotificationRecord(pParams: Uint8Array, input: NotificationInput, key: KeyPair): Obj {
  const p = parseParams(pParams)
  if (p.kind !== 'notification') throw new ProtocolError('INVALID', 'Expected notification params')
  if (input.recipientId !== p.args[0]) throw new ProtocolError('INVALID', 'Notification recipient mismatch')
  const record = signRecord(
    {
      eventId: input.eventId ?? randomId(),
      recipientId: input.recipientId,
      senderId: key.publicKeyHex,
      type: input.type,
      targetId: input.targetId,
      createdAt: input.createdAt ?? Date.now(),
      revision: input.revision ?? 1,
    },
    key,
    SIGNATURE_DOMAINS.notification,
  )
  return assertRecord(p, record)
}

export interface PrivateMessageInput {
  messageId?: string
  recipientId: string
  plaintext?: string
  /** Pre-encrypted envelope (v2) for internal SDK use; skips plaintext v1 encryption. */
  ciphertext?: string
  createdAt?: number
  revision?: number
}

export function buildPrivateMessageRecord(pParams: Uint8Array, input: PrivateMessageInput, key: KeyPair): Obj {
  const p = parseParams(pParams)
  if (p.kind !== 'private') throw new ProtocolError('INVALID', 'Expected private inbox params')
  if (input.recipientId !== p.args[0]) throw new ProtocolError('INVALID', 'Private message recipient mismatch')
  const messageId = input.messageId ?? randomId()
  const senderId = key.publicKeyHex
  const ciphertext =
    input.ciphertext !== undefined
      ? input.ciphertext
      : (() => {
          if (typeof input.plaintext !== 'string') throw new ProtocolError('INVALID', 'Missing private message plaintext')
          return encryptPrivateMessage(key.secretKey, senderId, input.recipientId, messageId, input.plaintext)
        })()
  const record = signRecord(
    {
      messageId,
      senderId,
      recipientId: input.recipientId,
      ciphertext,
      createdAt: input.createdAt ?? Date.now(),
      revision: input.revision ?? 1,
    },
    key,
    SIGNATURE_DOMAINS.privateMessage,
  )
  return assertRecord(p, record)
}

export function buildPrekeyBundleRecord(pParams: Uint8Array, bundle: PrekeyBundle, key: KeyPair): Obj {
  const p = parseParams(pParams)
  if (p.kind !== 'private') throw new ProtocolError('INVALID', 'Expected private inbox params')
  const recipientId = p.args[0]
  if (key.publicKeyHex !== recipientId || bundle?.identity !== recipientId)
    throw new ProtocolError('INVALID', 'Prekey bundle can only be published in the owner inbox')
  const valid = validatePrekeyBundle(bundle)
  const record = signRecord(
    {
      messageId: PREKEY_BUNDLE_MESSAGE_ID,
      senderId: recipientId,
      recipientId,
      ciphertext: encodePrekeyBundle(valid),
      createdAt: valid.createdAt,
      revision: valid.revision,
    },
    key,
    SIGNATURE_DOMAINS.privateMessage,
  )
  return assertRecord(p, record)
}

export interface ModerationInput {
  recordId?: string
  kind: 'label' | 'report' | 'filter'
  targetId: string
  label?: string
  reason?: string
  action?: 'hide' | 'warn' | 'blur'
  createdAt?: number
  revision?: number
}

export function buildModerationRecord(pParams: Uint8Array, input: ModerationInput, key: KeyPair): Obj {
  const p = parseParams(pParams)
  if (p.kind !== 'moderation') throw new ProtocolError('INVALID', 'Expected moderation params')
  const record: Obj = {
    recordId: input.recordId ?? randomId(),
    actorId: key.publicKeyHex,
    kind: input.kind,
    targetId: input.targetId,
    revision: input.revision ?? 1,
    createdAt: input.createdAt ?? Date.now(),
  }
  if (input.label !== undefined) record.label = input.label
  if (input.reason !== undefined) record.reason = input.reason
  if (input.action !== undefined) record.action = input.action
  const signed = signRecord(record, key, SIGNATURE_DOMAINS.moderationRecord)
  return assertRecord(p, signed)
}

/** Build canonical bytes of a valid, sorted record-log state from records. */
export function makeRecordLogState(p: DecodedParams, records: Obj[]): Uint8Array {
  if (!records.length) {
    return canonicalBytes({ version: 1, kind: p.kind, records: [] })
  }
  return mergeRecordLogs(
    p,
    records.map((record) => ({ version: 1, kind: p.kind, records: [record] })),
  )
}
