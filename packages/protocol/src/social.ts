// High-level client for all Fimgur social contracts. Each method validates,
// signs and persists one logical operation through a SocialTransport.
import {
  canonicalBytes,
  parseCanonicalJson,
} from './canonical.ts'
import {
  decryptPrivateMessage,
  type KeyPair,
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
  buildPrivateMessageRecord,
  buildReleaseState,
  buildSocialEdgeRecord,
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
  type ReleaseInput,
  type SocialEdgeInput,
  type VoteInput,
} from './build.ts'
import {
  commentPageParams,
  paramsFor,
  parseParams,
  randomId,
  socialGraphParams,
  socialShard,
  voteBucketParams,
  type DecodedParams,
  type SocialRelation,
} from './params.ts'
import {
  resolveHandleClaim,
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

/** journal/{userId}/YYYY-MM/NNNNN deterministic segment helper. */
export function journalSegment(date: Date | number = Date.now(), index = 1): string {
  const d = typeof date === 'number' ? new Date(date) : date
  const ym = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
  return `${ym}/${String(index).padStart(5, '0')}`
}

export class FimgurSocial {
  transport: SocialTransport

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

  /** Validate and write a signed-document state (or merged document). */
  async putDocument(params: Uint8Array, state: Obj): Promise<PublishResult> {
    const p = parseParams(params)
    const bytes = canonicalBytes(state)
    parseAndValidateState(p, bytes)
    const existing = await this.transport.get(params)
    if (existing) {
      try {
        await this.transport.update(params, bytes)
      } catch (e) {
        if (!(e instanceof ProtocolError) || e.code !== 'NOT_FOUND') throw e
        await this.transport.put(params, bytes)
      }
    } else {
      try {
        await this.transport.put(params, bytes)
      } catch (e) {
        // A concurrent writer may have created the contract first.
        const current = await this.transport.get(params).catch(() => null)
        if (!current) throw e
        await this.transport.update(params, bytes)
      }
    }
    return { params, bytes, state }
  }

  /** Add one signed record to a record-log contract (merge is idempotent). */
  async putRecord(params: Uint8Array, record: Obj): Promise<PublishResult> {
    const p = parseParams(params)
    validateRecordLog(p, { version: 1, kind: p.kind, records: [record] })
    const bytes = canonicalBytes({ version: 1, kind: p.kind, records: [record] })
    const existing = await this.transport.get(params)
    if (existing) {
      try {
        await this.transport.update(params, bytes)
      } catch (e) {
        if (!(e instanceof ProtocolError) || e.code !== 'NOT_FOUND') throw e
        await this.transport.put(params, bytes)
      }
    } else {
      try {
        await this.transport.put(params, bytes)
      } catch (e) {
        const current = await this.transport.get(params).catch(() => null)
        if (!current) throw e
        await this.transport.update(params, bytes)
      }
    }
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
    const result = await this.putDocument(p, state)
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
  ): Promise<PublishResult & { revision: number }> {
    const params = voteBucketParams(targetId, key.publicKeyHex)
    let nextRevision = revision
    if (nextRevision === undefined) {
      const state = await this.read(params)
      const records = state ? (state.records as Obj[]) : []
      const mine = records.find((r) => r.voterId === key.publicKeyHex)
      nextRevision = mine ? (mine.revision as number) + 1 : 1
    }
    const record = buildVoteRecord(params, { targetId, value, revision: nextRevision }, key)
    const result = await this.putRecord(params, record)
    return { ...result, revision: nextRevision }
  }

  async readVoteBucket(targetId: string, voterId: string): Promise<Obj[]> {
    const state = await this.read(voteBucketParams(targetId, voterId))
    return state ? (state.records as Obj[]) : []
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

  async sendPrivateMessage(
    key: KeyPair,
    segment: string,
    input: PrivateMessageInput,
  ): Promise<PublishResult> {
    const params = paramsFor.private(input.recipientId, segment)
    const record = buildPrivateMessageRecord(params, input, key)
    return this.putRecord(params, record)
  }

  async readPrivateInbox(
    key: KeyPair,
    userId: string,
    segment: string,
  ): Promise<{ record: Obj; plaintext: string }[]> {
    const state = await this.read(paramsFor.private(userId, segment))
    if (!state) return []
    const records = state.records as Obj[]
    return records.map((record) => ({
      record,
      plaintext: decryptPrivateMessage(key.secretKey, record as any),
    }))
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
