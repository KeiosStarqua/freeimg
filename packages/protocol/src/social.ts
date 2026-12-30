// High-level client for all Freeimg social contracts. Each method validates,
// signs and persists one logical operation through a SocialTransport.
import {
  canonicalBytes,
  parseCanonicalJson,
} from './canonical.ts'
import {
  PREKEY_BUNDLE_MESSAGE_ID,
  PREKEY_BUNDLE_SEGMENT,
  decodePrekeyBundle,
  decryptPrivateMessage,
  decryptPrivateMessageV2WithStore,
  prekeyStoreKey,
  encryptPrivateMessageV2,
  generatePrekeyPair,
  isPrivateMessageV2,
  signPrekeyBundle,
  type KeyPair,
  type PrekeyBundle,
  type PrekeyStore,
} from './crypto.ts'
import { ProtocolError } from './errors.ts'
import {
  buildCollectionState,
  buildCommentRecord,
  buildDiscoveryState,
  buildHandleClaim,
  buildIdentityState,
  buildJournalEntry,
  buildModerationRecord,
  buildNotificationRecord,
  buildPostState,
  buildPrekeyBundleRecord,
  buildPrivateMessageRecord,
  buildPublicFeedRecord,
  buildReleaseState,
  buildSocialEdgeRecord,
  buildViewRecord,
  buildVoteRecord,
  editPostState,
  makeDeviceGrant,
  type CollectionInput,
  type CommentInput,
  type DiscoveryInput,
  type IdentityInput,
  type JournalInput,
  type ModerationInput,
  type NotificationInput,
  type PostInput,
  type PrivateMessageInput,
  type PublicFeedEntryInput,
  type ReleaseInput,
  type SocialEdgeInput,
  type VoteInput,
} from './build.ts'
import {
  CAPS,
  commentPageParams,
  paramsFor,
  parseParams,
  publicFeedDay,
  publicFeedShard,
  publicFeedShards,
  randomId,
  socialGraphParams,
  socialShard,
  viewPageParams,
  viewShard,
  viewShards,
  voteBucketParams,
  type DecodedParams,
  type SocialRelation,
} from './params.ts'
import {
  resolveHandleClaim,
  summarizeViews,
  tallyVotes,
  voteShards,
} from './projections.ts'
import {
  decodeState,
  parseAndValidateState,
  validateRecordLog,
  validateState,
} from './schema.ts'
import type { SocialTransport } from './transport.ts'

type Obj = Record<string, unknown>

export interface PublishResult {
  params: Uint8Array
  bytes: Uint8Array
  state?: Obj
  record?: Obj
}

export interface PrekeyBundleOptions {
  bundleSize?: number
  force?: boolean
  createdAt?: number
}

export interface PrekeyBundleResult {
  bundle: PrekeyBundle
  record: Obj
  published: boolean
}

function checkBundleSize(bundleSize = 10): number {
  if (!Number.isInteger(bundleSize) || bundleSize < 1 || bundleSize > 64)
    throw new ProtocolError('INVALID', 'Invalid prekey bundle size')
  return bundleSize
}

/** journal/{userId}/YYYY-MM/NNNNN deterministic segment helper. */
export function journalSegment(date: Date | number = Date.now(), index = 1): string {
  const d = typeof date === 'number' ? new Date(date) : date
  const ym = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
  return `${ym}/${String(index).padStart(5, '0')}`
}

export class FreeimgSocial {
  transport: SocialTransport
  private voteRevisions = new Map<string, number>()

  constructor(transport: SocialTransport) {
    this.transport = transport
  }

  async read(params: Uint8Array): Promise<Obj | null> {
    const bytes = await this.transport.get(params)
    if (!bytes) return null
    return parseAndValidateState(parseParams(params), bytes)
  }

  async readBytes(params: Uint8Array): Promise<Uint8Array | null> {
    const bytes = await this.transport.get(params)
    if (!bytes) return null
    parseAndValidateState(parseParams(params), bytes)
    return bytes
  }

  private async write(params: Uint8Array, bytes: Uint8Array, options?: { create?: boolean }) {
    try {
      await this.transport.put(params, bytes, options)
    } catch (e) {
      if (e instanceof ProtocolError && e.code === 'OFFLINE') throw e
      // A concurrent first writer may have created the contract; merge with
      // update without an existence GET.
      try {
        await this.transport.update(params, bytes)
      } catch {
        throw e
      }
    }
  }

  /** Validate and write a signed-document state (or merged document). */
  async putDocument(params: Uint8Array, state: Obj, options?: { create?: boolean }): Promise<PublishResult> {
    const p = parseParams(params)
    const bytes = canonicalBytes(state)
    parseAndValidateState(p, bytes)
    await this.write(params, bytes, options)
    return { params, bytes, state }
  }

  /** Add one signed record to a record-log contract (merge is idempotent). */
  async putRecord(params: Uint8Array, record: Obj, options?: { create?: boolean }): Promise<PublishResult> {
    const p = parseParams(params)
    validateRecordLog(p, { version: 1, kind: p.kind, records: [record] })
    const bytes = canonicalBytes({ version: 1, kind: p.kind, records: [record] })
    await this.write(params, bytes, options)
    return { params, bytes, record }
  }

  // ---- identity ----

  async publishIdentity(key: KeyPair, input: IdentityInput): Promise<PublishResult> {
    const params = paramsFor.identity(key.publicKeyHex)
    const state = buildIdentityState(params, input, key)
    return this.putDocument(params, state)
  }

  async updateIdentity(
    key: KeyPair,
    input: Partial<IdentityInput> & { root?: string } = {},
  ): Promise<PublishResult> {
    const root = input.root ?? key.publicKeyHex
    const params = paramsFor.identity(root)
    const prev = await this.read(params)
    if (!prev) throw new ProtocolError('NOT_FOUND', 'Identity not found')
    const signer = input.signer ?? key.publicKeyHex
    const unsigned: IdentityInput = {
      username: (input.username ?? prev.username) as string,
      displayName: (input.displayName ?? prev.displayName) as string,
      bio: (input.bio ?? prev.bio) as string,
      links: (input.links ?? prev.links) as string[],
      devices: (input.devices ?? prev.devices) as IdentityInput['devices'],
      deviceEpoch: (input.deviceEpoch ?? prev.deviceEpoch) as number,
      revision: (prev.revision as number) + 1,
      signer,
    }
    if (prev.avatar !== undefined) unsigned.avatar = prev.avatar as Obj
    if (input.avatar !== undefined) unsigned.avatar = input.avatar
    if (prev.banner !== undefined) unsigned.banner = prev.banner as Obj
    if (input.banner !== undefined) unsigned.banner = input.banner
    const state = buildIdentityState(params, unsigned, key)
    return this.putDocument(params, state)
  }

  async readIdentity(identityId: string): Promise<Obj | null> {
    return this.read(paramsFor.identity(identityId))
  }

  async grantDevice(
    rootKey: KeyPair,
    rootIdentityId: string,
    devicePublicKey: string,
  ): Promise<PublishResult> {
    if (rootKey.publicKeyHex !== rootIdentityId)
      throw new ProtocolError('INVALID', 'Device grants must be signed by the root identity key')
    const params = paramsFor.identity(rootIdentityId)
    const prev = await this.read(params)
    if (!prev) throw new ProtocolError('NOT_FOUND', 'Identity not found')
    const epoch = (prev.deviceEpoch as number) + 1
    const keys = new Set<string>([
      ...(prev.devices as { key: string }[]).map((d) => d.key),
      devicePublicKey,
    ])
    const devices = [...keys]
      .sort()
      .map((key) => makeDeviceGrant(rootKey.secretKey, rootIdentityId, key, epoch))
    const unsigned: IdentityInput = {
      username: prev.username as string,
      displayName: prev.displayName as string,
      bio: prev.bio as string,
      links: prev.links as string[],
      devices,
      deviceEpoch: epoch,
      revision: (prev.revision as number) + 1,
      signer: rootIdentityId,
    }
    if (prev.avatar !== undefined) unsigned.avatar = prev.avatar as Obj
    if (prev.banner !== undefined) unsigned.banner = prev.banner as Obj
    const state = buildIdentityState(params, unsigned, rootKey)
    return this.putDocument(params, state)
  }

  async revokeDevice(
    rootKey: KeyPair,
    rootIdentityId: string,
    devicePublicKey: string,
  ): Promise<PublishResult> {
    if (rootKey.publicKeyHex !== rootIdentityId)
      throw new ProtocolError('INVALID', 'Device revocation must be signed by the root identity key')
    const params = paramsFor.identity(rootIdentityId)
    const prev = await this.read(params)
    if (!prev) throw new ProtocolError('NOT_FOUND', 'Identity not found')
    const epoch = (prev.deviceEpoch as number) + 1
    const devices = (prev.devices as { key: string }[])
      .map((d) => d.key)
      .filter((key) => key !== devicePublicKey)
      .sort()
      .map((key) => makeDeviceGrant(rootKey.secretKey, rootIdentityId, key, epoch))
    const unsigned: IdentityInput = {
      username: prev.username as string,
      displayName: prev.displayName as string,
      bio: prev.bio as string,
      links: prev.links as string[],
      devices,
      deviceEpoch: epoch,
      revision: (prev.revision as number) + 1,
      signer: rootIdentityId,
    }
    if (prev.avatar !== undefined) unsigned.avatar = prev.avatar as Obj
    if (prev.banner !== undefined) unsigned.banner = prev.banner as Obj
    const state = buildIdentityState(params, unsigned, rootKey)
    return this.putDocument(params, state)
  }

  // ---- handle registry ----

  async claimHandle(handle: string, key: KeyPair, revision = 1): Promise<PublishResult> {
    const params = paramsFor.handle(handle)
    const record = buildHandleClaim(params, { revision }, key)
    return this.putRecord(params, record)
  }

  async resolveHandle(handle: string, query?: string): Promise<Obj | null> {
    const state = await this.read(paramsFor.handle(handle))
    if (!state) return null
    return resolveHandleClaim(state.records as Obj[], query)
  }

  // ---- posts ----

  async publishPost(
    key: KeyPair,
    input: PostInput,
    { postId = randomId(), params }: { postId?: string; params?: Uint8Array } = {},
  ): Promise<PublishResult & { postId: string }> {
    const p = params ?? paramsFor.post(key.publicKeyHex, postId)
    const state = buildPostState(p, input, key)
    // New random post ids are fresh contracts; avoid the expensive missing GET.
    const result = await this.putDocument(p, state, params ? undefined : { create: true })
    return { ...result, postId }
  }

  async updatePost(
    key: KeyPair,
    postId: string,
    changes: Partial<PostInput>,
    { params }: { params?: Uint8Array } = {},
  ): Promise<PublishResult> {
    const p = params ?? paramsFor.post(key.publicKeyHex, postId)
    const prev = await this.read(p)
    if (!prev) throw new ProtocolError('NOT_FOUND', 'Post not found')
    const state = editPostState(p, prev, changes, key)
    return this.putDocument(p, state)
  }

  async deletePost(key: KeyPair, postId: string): Promise<PublishResult> {
    return this.updatePost(key, postId, { status: 'deleted' })
  }

  async readPost(authorId: string, postId: string, params?: Uint8Array): Promise<Obj | null> {
    return this.read(params ?? paramsFor.post(authorId, postId))
  }

  // ---- journal ----

  async appendJournal(
    key: KeyPair,
    segment: string,
    input: Omit<JournalInput, 'eventId' | 'sequence'> & { eventId?: string; sequence?: number },
  ): Promise<PublishResult> {
    const params = paramsFor.journal(key.publicKeyHex, segment)
    let withSequence: JournalInput = {
      ...input,
      sequence: input.sequence ?? 1,
    }
    if (!input.sequence) {
      // Derive next sequence from existing entries in the segment.
      const prev = await this.read(params)
      const records = prev ? (prev.records as Obj[]) : []
      withSequence = { ...input, sequence: records.length + 1 }
    }
    const record = buildJournalEntry(params, withSequence, key)
    return this.putRecord(params, record)
  }

  async readJournal(userId: string, segment: string): Promise<Obj[]> {
    const state = await this.read(paramsFor.journal(userId, segment))
    return state ? (state.records as Obj[]) : []
  }

  // ---- comments ----

  async addComment(
    key: KeyPair,
    postId: string,
    input: Omit<CommentInput, 'postId'> & { postId?: string },
    slot?: { epoch?: number; shard?: string; segment?: string },
  ): Promise<PublishResult> {
    const params = commentPageParams(postId, slot)
    const record = buildCommentRecord(params, { ...input, postId }, key)
    return this.putRecord(params, record)
  }

  async editComment(
    key: KeyPair,
    postId: string,
    commentId: string,
    changes: { content?: string; attachment?: Obj; deleted?: boolean },
    slot?: { epoch?: number; shard?: string; segment?: string },
  ): Promise<PublishResult> {
    const params = commentPageParams(postId, slot)
    const state = await this.read(params)
    const records = state ? (state.records as Obj[]) : []
    const prev = records.find(
      (r) => r.authorId === key.publicKeyHex && r.commentId === commentId,
    )
    if (!prev) throw new ProtocolError('NOT_FOUND', 'Comment not found on this page')
    const deleted = changes.deleted ?? Boolean(prev.deleted)
    const record = buildCommentRecord(
      params,
      {
        commentId,
        postId,
        parentId: prev.parentId as string | undefined,
        content: deleted ? '' : (changes.content ?? (prev.content as string)),
        attachment: changes.attachment ?? (prev.attachment as Obj | undefined),
        createdAt: prev.createdAt as number,
        updatedAt: Date.now(),
        revision: (prev.revision as number) + 1,
        deleted,
      },
      key,
    )
    return this.putRecord(params, record)
  }

  async readCommentPage(
    postId: string,
    slot?: { epoch?: number; shard?: string; segment?: string },
  ): Promise<Obj[]> {
    const state = await this.read(commentPageParams(postId, slot))
    return state ? (state.records as Obj[]) : []
  }

  // ---- votes ----

  async castVote(
    key: KeyPair,
    targetId: string,
    value: -1 | 0 | 1,
    revision?: number,
    options: { create?: boolean } = {},
  ): Promise<PublishResult & { revision: number }> {
    const params = voteBucketParams(targetId, key.publicKeyHex)
    const cacheKey = `${targetId}:${key.publicKeyHex}`
    const cached = this.voteRevisions.get(cacheKey) ?? 0
    const nextRevision = revision ?? cached + 1
    this.voteRevisions.set(cacheKey, Math.max(cached, nextRevision))
    const record = buildVoteRecord(params, { targetId, value, revision: nextRevision }, key)
    const result = await this.putRecord(params, record, options)
    return { ...result, revision: nextRevision }
  }

  async readVoteBucket(targetId: string, voterId: string): Promise<Obj[]> {
    const state = await this.read(voteBucketParams(targetId, voterId))
    const records = state ? (state.records as Obj[]) : []
    const cacheKey = `${targetId}:${voterId}`
    let max = this.voteRevisions.get(cacheKey) ?? 0
    for (const r of records) if (typeof r.revision === 'number' && r.revision > max) max = r.revision
    if (max) this.voteRevisions.set(cacheKey, max)
    return records
  }

  /** Read all 256 vote shards for a target and return every signed record. */
  async readAllVotes(targetId: string): Promise<Obj[]> {
    const out: Obj[] = []
    for (const shard of voteShards()) {
      const state = await this.read(paramsFor.vote(targetId, shard))
      if (state) out.push(...(state.records as Obj[]))
    }
    return out
  }

  async readVoteTally(targetId: string): Promise<ReturnType<typeof tallyVotes>> {
    return tallyVotes(await this.readAllVotes(targetId))
  }

  // ---- views ----

  /**
   * Record one anonymous view receipt. Callers are responsible for the replay
   * window (see DEFAULT_VIEW_DEDUPE_MS); retries with the same viewId merge
   * idempotently inside the view contract.
   */
  async recordView(
    viewerKey: KeyPair,
    postId: string,
    options: {
      viewId?: string
      viewedAt?: number
      revision?: number
      epoch?: string | number
      segment?: string
      params?: Uint8Array
    } = {},
  ): Promise<PublishResult & { viewId: string }> {
    const viewId = options.viewId ?? randomId()
    const params =
      options.params ??
      paramsFor.view(
        postId,
        options.epoch ?? 0,
        viewShard(viewId),
        options.segment ?? '00001',
      )
    const record = buildViewRecord(
      params,
      { viewId, postId, viewedAt: options.viewedAt, revision: options.revision },
      viewerKey,
    )
    const result = await this.putRecord(params, record)
    return { ...result, viewId }
  }

  async readViewsPage(
    postId: string,
    slot: { epoch?: string | number; shard?: string; segment?: string } = {},
  ): Promise<Obj[]> {
    const state = await this.read(viewPageParams(postId, slot))
    return state ? (state.records as Obj[]) : []
  }

  /** Read every view shard/page for a post and dedupe receipts by viewId. */
  async readAllViews(
    postId: string,
    options: { epoch?: string | number; maxSegments?: number } = {},
  ): Promise<Obj[]> {
    const epoch = options.epoch ?? 0
    const maxSegments = options.maxSegments ?? 8
    const fullBytes = CAPS.view - 32 * 1024
    const merged = new Map<string, Obj>()
    for (const shard of viewShards()) {
      for (let page = 1; page <= maxSegments; page++) {
        const segment = String(page).padStart(5, '0')
        const params = viewPageParams(postId, { epoch, shard, segment })
        const bytes = await this.readBytes(params)
        if (!bytes) break
        const state = parseAndValidateState(parseParams(params), bytes)
        for (const record of state.records as Obj[]) {
          const id = String(record.viewId)
          const prev = merged.get(id)
          if (
            !prev ||
            (record.revision as number) > (prev.revision as number) ||
            ((record.revision as number) === (prev.revision as number) &&
              canonicalBytes(record).join(',') > canonicalBytes(prev).join(','))
          )
            merged.set(id, record)
        }
        if (bytes.length < fullBytes) break
      }
    }
    return [...merged.values()]
  }

  async readViewCount(postId: string): Promise<ReturnType<typeof summarizeViews>> {
    return summarizeViews(await this.readAllViews(postId))
  }

  // ---- collections ----

  async publishCollection(
    key: KeyPair,
    collectionId: string,
    input: CollectionInput,
  ): Promise<PublishResult> {
    const params = paramsFor.collection(key.publicKeyHex, collectionId)
    const state = buildCollectionState(params, input, key)
    return this.putDocument(params, state)
  }

  async readCollection(owner: string, collectionId: string): Promise<Obj | null> {
    return this.read(paramsFor.collection(owner, collectionId))
  }

  // ---- social graph ----

  async setSocialEdge(
    key: KeyPair,
    input: SocialEdgeInput,
    revision?: number,
  ): Promise<PublishResult & { revision: number }> {
    const relation: SocialRelation = input.relation ?? 'follow'
    const params = socialGraphParams(key.publicKeyHex, input.targetType, input.targetId, relation)
    let nextRevision = revision ?? input.revision
    if (nextRevision === undefined) {
      const state = await this.read(params)
      const records = state ? (state.records as Obj[]) : []
      const keyId = `${relation}/${input.targetType}/${input.targetId}`
      const prev = records.find(
        (r) => `${r.relation}/${r.targetType}/${r.targetId}` === keyId,
      )
      nextRevision = prev ? (prev.revision as number) + 1 : 1
    }
    const record = buildSocialEdgeRecord(params, { ...input, relation, revision: nextRevision }, key)
    const result = await this.putRecord(params, record)
    return { ...result, revision: nextRevision }
  }

  async readSocialEdges(
    userId: string,
    targetType: 'user' | 'tag',
    targetId: string,
    relation: SocialRelation = 'follow',
  ): Promise<Obj[]> {
    const state = await this.read(socialGraphParams(userId, targetType, targetId, relation))
    return state ? (state.records as Obj[]) : []
  }

  // ---- discovery index ----

  async publishDiscoveryIndex(
    key: KeyPair,
    params: Uint8Array,
    input: DiscoveryInput,
  ): Promise<PublishResult> {
    const p = parseParams(params)
    if (p.kind !== 'discovery') throw new ProtocolError('INVALID', 'Expected discovery params')
    if (p.args[1] !== key.publicKeyHex) throw new ProtocolError('INVALID', 'Discovery publisher key mismatch')
    const state = buildDiscoveryState(params, input, key)
    return this.putDocument(params, state)
  }

  async readDiscoveryIndex(params: Uint8Array): Promise<Obj | null> {
    return this.read(params)
  }

  // ---- global public feed ----

  async publishPublicFeedEntry(key: KeyPair, input: PublicFeedEntryInput): Promise<PublishResult> {
    const authorId = input.authorId ?? key.publicKeyHex
    const params = paramsFor.publicFeed(publicFeedDay(input.createdAt), publicFeedShard(authorId))
    const record = buildPublicFeedRecord(params, { ...input, authorId }, key)
    return this.putRecord(params, record)
  }

  async readPublicFeedShard(day: string, shard: string): Promise<Obj[]> {
    const state = await this.read(paramsFor.publicFeed(day, shard))
    return state ? (state.records as Obj[]) : []
  }

  async readPublicFeedDay(day: string, opts: { tolerateErrors?: boolean } = {}): Promise<Obj[]> {
    const out: Obj[] = []
    for (const shard of publicFeedShards()) {
      try {
        const state = await this.read(paramsFor.publicFeed(day, shard))
        if (state) out.push(...(state.records as Obj[]))
      } catch (e) {
        if (!opts.tolerateErrors) throw e
      }
    }
    return out
  }

  // ---- notifications ----

  async sendNotification(
    key: KeyPair,
    segment: string,
    input: NotificationInput,
  ): Promise<PublishResult> {
    const params = paramsFor.notification(input.recipientId, segment)
    const record = buildNotificationRecord(params, input, key)
    return this.putRecord(params, record)
  }

  async readNotifications(userId: string, segment: string): Promise<Obj[]> {
    const state = await this.read(paramsFor.notification(userId, segment))
    return state ? (state.records as Obj[]) : []
  }

  // ---- private inbox ----

  async publishPrekeyBundle(
    key: KeyPair,
    store: PrekeyStore,
    opts: PrekeyBundleOptions = {},
  ): Promise<PrekeyBundleResult> {
    const bundleSize = checkBundleSize(opts.bundleSize)
    const existing = await this.readPrekeyRecord(key.publicKeyHex)
    const revision = (typeof existing?.revision === 'number' ? (existing.revision as number) : 0) + 1
    const spk = generatePrekeyPair(store, 'spk')
    const otks = Array.from({ length: bundleSize }, () => generatePrekeyPair(store, 'otk'))
    const bundle = signPrekeyBundle(key, {
      spk,
      otks,
      createdAt: opts.createdAt ?? Date.now(),
      revision,
    })
    const params = paramsFor.private(key.publicKeyHex, PREKEY_BUNDLE_SEGMENT)
    const record = buildPrekeyBundleRecord(params, bundle, key)
    await this.putRecord(params, record)
    return { bundle, record, published: true }
  }

  async ensurePrekeyBundle(
    key: KeyPair,
    store: PrekeyStore,
    opts: PrekeyBundleOptions = {},
  ): Promise<PrekeyBundleResult> {
    const bundleSize = checkBundleSize(opts.bundleSize)
    const existingRecord = await this.readPrekeyRecord(key.publicKeyHex)
    let existing: PrekeyBundle | null = null
    if (existingRecord) {
      try {
        const parsed = decodePrekeyBundle(existingRecord.ciphertext as string)
        if (parsed.identity === key.publicKeyHex && parsed.revision === existingRecord.revision) {
          existing = parsed
        }
      } catch {
        existing = null
      }
    }
    const spkPriv = existing ? store.get(prekeyStoreKey(existing.spk.id, 'spk')) : undefined
    if (!opts.force && existing && existingRecord && spkPriv && spkPriv.length === 32) {
      const available = existing.otks.filter((o) => {
        const priv = store.get(prekeyStoreKey(o.id, 'otk'))
        return !!priv && priv.length === 32
      })
      if (available.length === existing.otks.length && available.length >= bundleSize) {
        return { bundle: existing, record: existingRecord, published: false }
      }
      const preserved = available.slice(0, bundleSize)
      const added = Array.from({ length: bundleSize - preserved.length }, () =>
        generatePrekeyPair(store, 'otk'),
      )
      const bundle = signPrekeyBundle(key, {
        spk: existing.spk,
        otks: [...preserved, ...added],
        createdAt: opts.createdAt ?? Date.now(),
        revision: existing.revision + 1,
      })
      const params = paramsFor.private(key.publicKeyHex, PREKEY_BUNDLE_SEGMENT)
      const record = buildPrekeyBundleRecord(params, bundle, key)
      await this.putRecord(params, record)
      return { bundle, record, published: true }
    }
    return this.publishPrekeyBundle(key, store, opts)
  }

  async readPrekeyBundle(recipientId: string): Promise<PrekeyBundle | null> {
    const record = await this.readPrekeyRecord(recipientId)
    if (!record) return null
    try {
      const bundle = decodePrekeyBundle(record.ciphertext as string)
      if (bundle.identity !== recipientId || bundle.revision !== record.revision) return null
      return bundle
    } catch {
      return null
    }
  }

  private async readPrekeyRecord(recipientId: string): Promise<Obj | null> {
    try {
      const state = await this.read(paramsFor.private(recipientId, PREKEY_BUNDLE_SEGMENT))
      if (!state) return null
      const records = state.records as Obj[]
      return (
        records.find(
          (r) =>
            r.messageId === PREKEY_BUNDLE_MESSAGE_ID &&
            r.senderId === recipientId &&
            r.recipientId === recipientId,
        ) ?? null
      )
    } catch {
      return null
    }
  }

  async sendPrivateMessage(
    key: KeyPair,
    segment: string,
    input: PrivateMessageInput,
    opts: { prekeyBundle?: PrekeyBundle } = {},
  ): Promise<PublishResult> {
    const params = paramsFor.private(input.recipientId, segment)
    if (opts.prekeyBundle) {
      const messageId = input.messageId ?? randomId()
      const ciphertext =
        input.ciphertext ??
        (() => {
          if (typeof input.plaintext !== 'string')
            throw new ProtocolError('INVALID', 'Missing private message plaintext')
          return encryptPrivateMessageV2(
            key.secretKey,
            key.publicKeyHex,
            input.recipientId,
            messageId,
            input.plaintext,
            opts.prekeyBundle,
          )
        })()
      const record = buildPrivateMessageRecord(params, { ...input, messageId, ciphertext }, key)
      return this.putRecord(params, record)
    }
    const record = buildPrivateMessageRecord(params, input, key)
    return this.putRecord(params, record)
  }

  /** Send v2 (forward-secret) when the recipient has a valid prekey bundle, else legacy v1. */
  async sendForwardSecretPrivateMessage(
    key: KeyPair,
    segment: string,
    input: PrivateMessageInput,
  ): Promise<PublishResult> {
    const messageId = input.messageId ?? randomId()
    const bundle = await this.readPrekeyBundle(input.recipientId)
    if (bundle) {
      return this.sendPrivateMessage(key, segment, { ...input, messageId }, { prekeyBundle: bundle })
    }
    return this.sendPrivateMessage(key, segment, { ...input, messageId })
  }

  private decryptInboxRecords(
    key: KeyPair,
    userId: string,
    records: Obj[],
    store: PrekeyStore | undefined,
    consumedOtkIds: Set<string>,
  ): { record: Obj; plaintext: string }[] {
    const out: { record: Obj; plaintext: string }[] = []
    for (const record of records) {
      if (
        record.messageId === PREKEY_BUNDLE_MESSAGE_ID &&
        record.senderId === userId &&
        record.recipientId === userId
      ) {
        continue
      }
      const ciphertext = record.ciphertext as string
      if (isPrivateMessageV2(ciphertext)) {
        if (!store) continue
        try {
          const decrypted = decryptPrivateMessageV2WithStore(key.secretKey, record as any, store, {
            consume: false,
          })
          if (decrypted.consumedOtkId) consumedOtkIds.add(decrypted.consumedOtkId)
          out.push({ record, plaintext: decrypted.plaintext })
        } catch {
          // Skip v2 records whose prekey was consumed/deleted or not addressed to this key.
        }
      } else {
        out.push({ record, plaintext: decryptPrivateMessage(key.secretKey, record as any) })
      }
    }
    return out
  }

  private async finishConsumedPrekeys(
    key: KeyPair,
    userId: string,
    store: PrekeyStore | undefined,
    consumedOtkIds: Set<string>,
  ) {
    if (!store || key.publicKeyHex !== userId || consumedOtkIds.size === 0) return
    for (const id of consumedOtkIds) store.delete(prekeyStoreKey(id, 'otk'))
    try {
      await this.ensurePrekeyBundle(key, store)
    } catch {
      // Best-effort republish; local otk is already consumed.
    }
  }

  async readPrivateInbox(
    key: KeyPair,
    userId: string,
    segment: string,
    opts: { prekeyStore?: PrekeyStore } = {},
  ): Promise<{ record: Obj; plaintext: string }[]> {
    return (await this.readPrivateInboxSegments(key, userId, [segment], opts)).items
  }

  /** Read and decrypt several inbox segments as one batch so a reused OTK still decrypts. */
  async readPrivateInboxSegments(
    key: KeyPair,
    userId: string,
    segments: string[],
    opts: { prekeyStore?: PrekeyStore } = {},
  ): Promise<{ items: { record: Obj; plaintext: string }[]; segmentsWithMessages: string[] }> {
    const fetched: { segment: string; state: Obj | null }[] = []
    for (const segment of segments) {
      let state: Obj | null
      try {
        state = await this.read(paramsFor.private(userId, segment))
      } catch {
        continue
      }
      fetched.push({ segment, state })
    }
    return this.decryptPrivateInboxSegments(key, userId, fetched, opts)
  }

  /** Decrypt pre-fetched inbox segments together so a reused OTK still decrypts. */
  async decryptPrivateInboxSegments(
    key: KeyPair,
    userId: string,
    segments: { segment: string; state: Obj | null }[],
    opts: { prekeyStore?: PrekeyStore } = {},
  ): Promise<{ items: { record: Obj; plaintext: string }[]; segmentsWithMessages: string[] }> {
    const store = opts.prekeyStore
    const consumed = new Set<string>()
    const out: { record: Obj; plaintext: string }[] = []
    const segmentsWithMessages: string[] = []
    for (const { segment, state } of segments) {
      if (!state) continue
      const items = this.decryptInboxRecords(key, userId, state.records as Obj[], store, consumed)
      if (items.length) {
        segmentsWithMessages.push(segment)
        out.push(...items)
      }
    }
    await this.finishConsumedPrekeys(key, userId, store, consumed)
    return { items: out, segmentsWithMessages }
  }

  // ---- moderation ----

  async putModerationRecord(
    key: KeyPair,
    providerId: string,
    input: ModerationInput,
  ): Promise<PublishResult> {
    const params = paramsFor.moderation(providerId)
    const record = buildModerationRecord(params, input, key)
    return this.putRecord(params, record)
  }

  async readModeration(providerId: string): Promise<Obj[]> {
    const state = await this.read(paramsFor.moderation(providerId))
    return state ? (state.records as Obj[]) : []
  }

  // ---- release registry ----

  async publishRelease(
    key: KeyPair,
    protocol: string,
    input: ReleaseInput,
  ): Promise<PublishResult> {
    const params = paramsFor.release(protocol, key.publicKeyHex)
    const state = buildReleaseState(params, input, key)
    return this.putDocument(params, state)
  }

  async readRelease(protocol: string, authority: string): Promise<Obj | null> {
    return this.read(paramsFor.release(protocol, authority))
  }
}

export { decodeState, parseCanonicalJson, validateState }
export { randomId, socialShard }
export function encodeRecordsState(p: DecodedParams, records: Obj[]): Uint8Array {
  const merged = new Map<string, Obj>()
  for (const record of records) {
    const [{ key }] = validateRecordLog(p, { version: 1, kind: p.kind, records: [record] })
    merged.set(key, record)
  }
  const ordered = [...merged.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([, r]) => r)
  return canonicalBytes({ version: 1, kind: p.kind, records: ordered })
}
