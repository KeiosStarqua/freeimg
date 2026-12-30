// Protocol-facing helpers for the web UI: discovery publishing/reading,
// posts, comments, votes, collections, social graph, notifications, private
// inbox, moderation and journals. Every write validates through FreeimgSocial.
import { postRef } from '@freeimg/core'
import {
  buildCollectionState,
  buildCommentRecord,
  commentPageParams,
  discoveryEntryFromPost,
  extractMentions,
  isTargetHidden,
  journalSegment,
  mergePublicFeedRecords,
  openPrivateCollection,
  paramsFor,
  parseAndValidateState,
  parseParams,
  publicFeedDay,
  publicFeedShard,
  publicFeedShards,
  randomId,
  resolveHandleClaim,
  sha256Hex,
  sortComments,
  summarizeModeration,
  tallyVotes,
  voteShards,
  type KeyPair,
  type ModerationSummary,
} from '@freeimg/protocol'
import { FreeimgSocial } from '@freeimg/protocol'
import {
  backgroundSocialClient,
  createSocialTransport,
  isTooLarge,
  mapFeedReads,
  withFreshSocial,
  type FeedReadOptions,
  writeSocialClient,
} from './transport.ts'
import { readSentMessages, saveSentMessage } from './outbox.ts'
import { prekeyStoreFor } from './prekeys.ts'
import type {
  CollectionEntry,
  CollectionState,
  CollectionSummary,
  CommentRecord,
  DiscoveryEntry,
  DiscoveryState,
  IdentityState,
  JournalEntry,
  ModerationRecord,
  NotificationRecord,
  PostState,
  PrivateMessageRecord,
  PublicFeedRecord,
  SocialEdgeRecord,
  VoteRecord,
} from './types.ts'

const textEnc = new TextEncoder()

const FOLLOWING_KEY = 'freeimg.following.v1'
const FOLLOWING_TAGS_KEY = 'freeimg.following.tags.v1'
const PUBLISHERS_KEY = 'freeimg.publishers.v1'
const MODERATORS_KEY = 'freeimg.moderators.v1'
const COLLECTIONS_KEY = 'freeimg.collections.v1'
const BLOCKED_KEY = 'freeimg.blocked.v1'
const MUTED_KEY = 'freeimg.muted.v1'

// The opaque website iframe denies Web Storage, so lists need an in-memory copy.
const listMemory = new Map<string, string[]>()
const touchedLists = new Set<string>()

function readStoredList(key: string): string[] | null {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return null
  }
}

function loadList(key: string): string[] {
  if (touchedLists.has(key)) return listMemory.get(key) ?? []
  const stored = readStoredList(key)
  if (stored !== null) {
    listMemory.set(key, stored)
    return stored
  }
  return listMemory.get(key) ?? []
}

function saveList(key: string, values: string[]) {
  const next = [...new Set(values)].sort()
  touchedLists.add(key)
  listMemory.set(key, next)
  try {
    localStorage.setItem(key, JSON.stringify(next))
  } catch {}
}

function hydrateList(key: string, values: string[]) {
  if (touchedLists.has(key)) return
  const next = [...new Set(values)].sort()
  listMemory.set(key, next)
  try {
    localStorage.setItem(key, JSON.stringify(next))
  } catch {}
}

export const loadFollowing = () => loadList(FOLLOWING_KEY)
export const loadFollowingTags = () => loadList(FOLLOWING_TAGS_KEY)
export const loadPublishers = () => loadList(PUBLISHERS_KEY)
export const loadBlocked = () => loadList(BLOCKED_KEY)
export const loadMuted = () => loadList(MUTED_KEY)
export const loadModerators = () => loadList(MODERATORS_KEY)

function setLocalList(key: string, values: string[]) {
  saveList(key, values)
}

export function setLocalBlocked(id: string, active: boolean) {
  setLocalList(BLOCKED_KEY, active ? [...loadBlocked(), id] : loadBlocked().filter((x) => x !== id))
}
export function setLocalMuted(id: string, active: boolean) {
  setLocalList(MUTED_KEY, active ? [...loadMuted(), id] : loadMuted().filter((x) => x !== id))
}
export function addModerator(id: string) {
  setLocalList(MODERATORS_KEY, [...loadModerators(), id])
}
export function removeModerator(id: string) {
  setLocalList(MODERATORS_KEY, loadModerators().filter((x) => x !== id))
}

export function addPublisher(id: string) {
  setLocalList(PUBLISHERS_KEY, [...loadList(PUBLISHERS_KEY), id])
}
export function removePublisher(id: string) {
  setLocalList(PUBLISHERS_KEY, loadList(PUBLISHERS_KEY).filter((x) => x !== id))
}
export function knownPublishers(ownId?: string): string[] {
  const all = new Set<string>([...loadFollowing(), ...loadList(PUBLISHERS_KEY)])
  if (ownId) all.add(ownId)
  return [...all]
}

// ---- discovery ----

export interface FeedItem {
  entry: DiscoveryEntry
  post: PostState
}

export function discoveryParams(index: 'latest' | 'trending' | 'top' | 'tag' | 'search', publisher: string, bucket = 'all') {
  return paramsFor.discovery(index, publisher, bucket, '00')
}

export async function collectDiscovery(
  publishers: string[],
  index: 'latest' | 'trending' | 'top' | 'tag' | 'search' = 'latest',
  bucket = 'all',
  readOptions?: FeedReadOptions,
): Promise<DiscoveryEntry[]> {
  const seen = new Map<string, DiscoveryEntry>()
  // One publisher being offline must not hide the rest of the feed.
  const states = await mapFeedReads(
    [...new Set(publishers)],
    async (social, publisher) =>
      (await social.readDiscoveryIndex(
        discoveryParams(index, publisher, bucket),
      )) as unknown as DiscoveryState | null,
    () => null,
    readOptions,
  )
  for (const state of states) {
    if (!state) continue
    for (const entry of state.entries) seen.set(`${entry.authorId}/${entry.postId}`, entry)
  }
  return [...seen.values()]
}

function displayOrder(
  index: 'latest' | 'trending' | 'top' | 'tag' | 'search',
) {
  if (index === 'trending' || index === 'top') {
    return (a: DiscoveryEntry, b: DiscoveryEntry) =>
      b.scoreEstimate - a.scoreEstimate || b.createdAt - a.createdAt
  }
  return (a: DiscoveryEntry, b: DiscoveryEntry) => b.createdAt - a.createdAt
}

async function verifyEntries(
  entries: DiscoveryEntry[],
  limit: number,
  readOptions?: FeedReadOptions,
): Promise<FeedItem[]> {
  const blocked = new Set(loadBlocked())
  const muted = new Set(loadMuted())
  const candidates = entries.filter((entry) => !blocked.has(entry.authorId) && !muted.has(entry.authorId))
  const out: FeedItem[] = []
  for (let start = 0; start < candidates.length && out.length < limit; start += limit) {
    const chunk = candidates.slice(start, start + limit)
    // Skip entries whose post state cannot be verified right now.
    const verified = await mapFeedReads(
      chunk,
      async (social, entry) => {
        const state = (await social.readPost(entry.authorId, entry.postId)) as unknown as PostState | null
        if (!state || state.status !== 'active' || state.visibility !== 'public') return null
        return { entry, post: state }
      },
      () => null,
      readOptions,
    )
    for (const item of verified) {
      if (out.length >= limit) break
      if (item) out.push(item)
    }
  }
  return out
}

export async function loadFeed(
  publishers: string[],
  index: 'latest' | 'trending' | 'top' | 'tag' | 'search' = 'latest',
  bucket = 'all',
  limit = 36,
  readOptions?: FeedReadOptions,
): Promise<FeedItem[]> {
  const entries = (await collectDiscovery(publishers, index, bucket, readOptions)).sort(displayOrder(index))
  return verifyEntries(entries, limit, readOptions)
}

/** Search via search-index buckets when an indexer published them, else null. */
export async function searchIndexFeed(
  publishers: string[],
  query: string,
  limit = 36,
): Promise<FeedItem[] | null> {
  const tokens = [...new Set(
    query
      .toLowerCase()
      .split(/[^a-z0-9_-]+/)
      .filter((t) => /^[a-z0-9_-]{1,32}$/.test(t)),
  )].slice(0, 6)
  if (!tokens.length) return []
  const tasks = [...new Set(publishers)].flatMap((publisher) =>
    tokens.map((token) => ({ publisher, token })),
  )
  const states = await mapFeedReads(
    tasks,
    async (social, { publisher, token }) =>
      (await social.readDiscoveryIndex(
        discoveryParams('search', publisher, token),
      )) as unknown as DiscoveryState | null,
    () => null,
    { timeoutMs: 1200, budgetMs: 2500 },
  )
  const matches = new Map<string, { entry: DiscoveryEntry; hits: Set<string>; publisher: string }>()
  let indexFound = false
  states.forEach((state, i) => {
    if (!state) return
    indexFound = true
    const { publisher, token } = tasks[i]
    for (const entry of state.entries) {
      const key = `${entry.authorId}/${entry.postId}`
      const current = matches.get(key)
      // Keep one entry per post from the publisher with the most token hits.
      if (!current) matches.set(key, { entry, hits: new Set([token]), publisher })
      else if (current.publisher === publisher) {
        current.hits.add(token)
        if (entry.scoreEstimate > current.entry.scoreEstimate) current.entry = entry
      }
    }
  })
  if (!indexFound) return null
  const entries = [...matches.values()]
    .filter((m) => m.hits.size === tokens.length)
    .map((m) => m.entry)
    .sort((a, b) => b.createdAt - a.createdAt)
  return verifyEntries(entries, limit)
}

export function findEntry(entries: DiscoveryEntry[], authorId: string, postId: string) {
  return entries.find((e) => e.authorId === authorId && e.postId === postId)
}

export async function publishDiscoveryForPost(
  key: KeyPair,
  post: PostState,
  remove: boolean,
  social: FreeimgSocial,
) {
  const specs: { index: 'latest' | 'tag'; bucket: string }[] = [{ index: 'latest', bucket: 'all' }]
  for (const tag of post.tags) specs.push({ index: 'tag', bucket: tag })
  for (const spec of specs) {
    const params = discoveryParams(spec.index, key.publicKeyHex, spec.bucket)
    let existing: DiscoveryState | null = null
    try {
      existing = (await social.readDiscoveryIndex(params)) as unknown as DiscoveryState | null
    } catch {
      existing = null
    }
    const prev = existing?.entries ?? []
    const without = prev.filter((e) => !(e.authorId === post.authorId && e.postId === post.postId))
    if (remove) {
      if (!existing) continue
      await social.publishDiscoveryIndex(key, params, {
        entries: without,
        revision: (existing.revision ?? 0) + 1,
      })
      continue
    }
    const old = prev.find((e) => e.authorId === post.authorId && e.postId === post.postId)
    const entry = discoveryEntryFromPost(
      post as any,
      old?.scoreEstimate ?? 0,
      post.items[0]?.reference,
    ) as unknown as DiscoveryEntry
    const entries = [...without, entry]
    await social.publishDiscoveryIndex(key, params, {
      entries,
      revision: (existing?.revision ?? 0) + 1,
    })
  }
}

// ---- global public feed (sharded by UTC day + author shard) ----

function discoveryEntryFromFeed(record: PublicFeedRecord): DiscoveryEntry {
  const entry: DiscoveryEntry = {
    postId: record.postId,
    authorId: record.authorId,
    title: record.title,
    tags: record.tags,
    createdAt: record.createdAt,
    postRevision: record.postRevision,
    scoreEstimate: 0,
  }
  if (record.thumbnail !== undefined) entry.thumbnail = record.thumbnail
  return entry
}

export async function collectPublicFeed(
  days = 2,
  now = Date.now(),
  readOptions?: FeedReadOptions,
): Promise<DiscoveryEntry[]> {
  const tasks: { day: string; shard: string }[] = []
  for (let i = 0; i < days; i++) {
    const day = publicFeedDay(now - i * 86_400_000)
    for (const shard of publicFeedShards()) tasks.push({ day, shard })
  }
  const chunks = await mapFeedReads(
    tasks,
    async (social, { day, shard }) => {
      const state = await social.read(paramsFor.publicFeed(day, shard))
      return ((state?.records ?? []) as unknown) as PublicFeedRecord[]
    },
    () => [],
    readOptions,
  )
  const records = chunks.flat()
  return mergePublicFeedRecords(records as unknown as Record<string, unknown>[]).map((r) =>
    discoveryEntryFromFeed(r as unknown as PublicFeedRecord),
  )
}

export async function loadGlobalFeed(
  limit = 36,
  days = 2,
  readOptions?: FeedReadOptions,
  now = Date.now(),
): Promise<FeedItem[]> {
  const entries = (await collectPublicFeed(days, now, readOptions)).sort((a, b) => b.createdAt - a.createdAt)
  return verifyEntries(entries, limit, readOptions)
}

/** Global-feed posts for one author; verifies only that author's entries. */
export async function loadGlobalAuthorFeed(authorId: string, limit = 48): Promise<FeedItem[]> {
  const entries = (await collectPublicFeed()).filter((entry) => entry.authorId === authorId)
  return verifyEntries(entries, limit)
}

export function mergeFeedItems(...lists: FeedItem[][]): FeedItem[] {
  const merged = new Map<string, FeedItem>()
  for (const list of lists) {
    for (const item of list) {
      const key = `${item.post.authorId}/${item.post.postId}`
      if (!merged.has(key)) merged.set(key, item)
    }
  }
  return [...merged.values()]
}

export async function publishPublicFeedForPost(
  key: KeyPair,
  post: PostState,
  remove: boolean,
  social: FreeimgSocial,
) {
  const params = paramsFor.publicFeed(publicFeedDay(post.createdAt), publicFeedShard(post.authorId))
  const state = await social.read(params)
  const records = ((state?.records ?? []) as unknown) as PublicFeedRecord[]
  const prev = records.find((r) => r.authorId === post.authorId && r.postId === post.postId)
  const tombstone = remove || post.status !== 'active' || post.visibility !== 'public'
  if (tombstone && !prev) return
  const thumbnail = tombstone ? prev?.thumbnail : post.items[0]?.reference
  await social.publishPublicFeedEntry(key, {
    postId: post.postId,
    authorId: post.authorId,
    title: tombstone ? prev!.title : post.title,
    tags: tombstone ? prev!.tags : post.tags,
    ...(thumbnail !== undefined ? { thumbnail } : {}),
    createdAt: post.createdAt,
    postRevision: tombstone ? prev!.postRevision : post.revision,
    deleted: tombstone,
    revision: (prev?.revision ?? 0) + 1,
  })
}

// ---- journals ----

export function monthSegment(offsetMonths = 0, page = 1): string {
  const now = new Date()
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offsetMonths, 1))
  return journalSegment(d, page)
}

export function recentSegments(months = 6): string[] {
  const out: string[] = []
  for (let i = 0; i < months; i++) out.push(monthSegment(i, 1))
  return out
}

// Journal and discovery indexing do read-modify-write GETs that can stall on
// missing contracts; keep them off the shared background/view/notification socket.
let journalClient: FreeimgSocial | null = null
function journalSocialClient(): FreeimgSocial {
  if (!journalClient) journalClient = new FreeimgSocial(createSocialTransport())
  return journalClient
}

let indexClient: FreeimgSocial | null = null
function indexSocialClient(): FreeimgSocial {
  if (!indexClient) indexClient = new FreeimgSocial(createSocialTransport())
  return indexClient
}

export async function appendJournalSafe(
  key: KeyPair,
  type: JournalEntry['type'],
  target: string,
) {
  try {
    await journalSocialClient().appendJournal(key, monthSegment(0, 1), { type, target })
  } catch (e) {
    // Contract size limits can require a new segment; journal is non-critical
    // for the primary action, so surface only as an ignored best-effort.
    if (isTooLarge(e)) {
      try {
        await journalSocialClient().appendJournal(key, monthSegment(0, 2), { type, target })
      } catch {}
    }
  }
}

export async function readRecentJournal(userId: string, months = 3): Promise<JournalEntry[]> {
  const chunks = await mapFeedReads(
    recentSegments(months),
    async (social, segment) => (await social.readJournal(userId, segment)) as unknown as JournalEntry[],
    () => [] as JournalEntry[],
  )
  const seen = new Map<string, JournalEntry>()
  for (const records of chunks) for (const rec of records) seen.set(rec.eventId, rec)
  return [...seen.values()].sort((a, b) => b.timestamp - a.timestamp || b.sequence - a.sequence)
}

// ---- posts ----

// Serializes discovery/public-feed read-modify-write updates so two uploads
// finishing close together cannot overwrite each other's index entries.
let postIndexQueue: Promise<void> = Promise.resolve()

function queuePostIndex(work: () => Promise<void>): Promise<void> {
  const next = postIndexQueue.then(work, work)
  postIndexQueue = next.catch(() => {})
  return next
}

async function indexPost(
  key: KeyPair,
  state: PostState,
  event: 'post.created' | 'post.updated' | 'post.deleted',
) {
  const social = indexSocialClient()
  const deleted = state.status === 'deleted'
  await publishDiscoveryForPost(key, state, deleted, social)
  await publishPublicFeedForPost(key, state, deleted || state.visibility !== 'public', social)
  await appendJournalSafe(key, event, postRef(key.publicKeyHex, state.postId))
}

export async function publishSocialPost(
  key: KeyPair,
  input: Parameters<FreeimgSocial['publishPost']>[1],
  postId?: string,
): Promise<{ postId: string; state: PostState }> {
  const social = writeSocialClient()
  const result = await social.publishPost(key, input, postId ? { postId } : undefined)
  const state = result.state as unknown as PostState
  // Indexing and journal writes are best-effort; the post contract is already
  // published, so do not hold the upload result on these extra contracts.
  void queuePostIndex(() => indexPost(key, state, 'post.created')).catch((e) =>
    console.warn('Background post indexing failed:', e),
  )
  return { postId: result.postId, state }
}

export async function updateSocialPost(
  key: KeyPair,
  post: PostState,
  changes: Parameters<FreeimgSocial['updatePost']>[2],
): Promise<PostState> {
  const social = writeSocialClient()
  const result = await social.updatePost(key, post.postId, changes)
  const state = result.state as unknown as PostState
  await queuePostIndex(() => indexPost(key, state, 'post.updated'))
  return state
}

export async function deleteSocialPost(key: KeyPair, post: PostState): Promise<PostState> {
  const social = writeSocialClient()
  const result = await social.deletePost(key, post.postId)
  const state = result.state as unknown as PostState
  await queuePostIndex(() => indexPost(key, state, 'post.deleted'))
  return state
}

// ---- votes ----

export function voteTargetForPost(post: { authorId: string; postId: string }) {
  return postRef(post.authorId, post.postId)
}

export function voteTargetForComment(postId: string, comment: { authorId: string; commentId: string }) {
  return sha256Hex(textEnc.encode(`comment:${postId}:${comment.authorId}:${comment.commentId}`))
}

export async function readOwnVote(key: KeyPair, targetId: string): Promise<VoteRecord | null> {
  try {
    const [records] = await mapFeedReads<string, VoteRecord[]>(
      [targetId],
      (social, target) => social.readVoteBucket(target, key.publicKeyHex) as unknown as Promise<VoteRecord[]>,
      () => [],
      { timeoutMs: 1200, budgetMs: 1500 },
    )
    const mine = (records ?? []).filter((r) => r.voterId === key.publicKeyHex)
    mine.sort((a, b) => b.revision - a.revision)
    return mine[0] ?? null
  } catch {
    return null
  }
}

export async function castVote(
  key: KeyPair,
  targetId: string,
  value: -1 | 0 | 1,
  revision?: number,
  options?: { create?: boolean },
) {
  return writeSocialClient().castVote(key, targetId, value, revision, options)
}

export async function readTally(targetId: string) {
  const results = await mapFeedReads<string, any[] | null>(
    voteShards(),
    async (social, shard) => {
      const state = await social.read(paramsFor.vote(targetId, shard))
      return state ? (state.records as any[]) : []
    },
    () => null,
    { timeoutMs: 900, budgetMs: 2500, concurrency: 16 },
  )
  const records = results.flatMap((r) => r ?? [])
  return { ...tallyVotes(records), complete: results.every((r) => r !== null) }
}

export function tallyFromRecords(records: VoteRecord[]) {
  return tallyVotes(records as unknown as Record<string, unknown>[])
}

// ---- comments ----

function pageSegment(n: number) {
  return String(n).padStart(5, '0')
}

export function commentSlot(n: number) {
  return { epoch: 0, shard: '00', segment: pageSegment(n) }
}

// Comment pages hold up to 512 KiB and a single comment is under 16 KiB, so
// later pages can only exist once an earlier page is nearly full.
const COMMENT_PAGE_FULL_BYTES = 512 * 1024 - 32 * 1024

export async function readAllComments(
  postId: string,
  onUpdate?: (records: CommentRecord[]) => void,
): Promise<CommentRecord[]> {
  const merged = new Map<string, CommentRecord>()
  const emit = () => onUpdate?.([...merged.values()])
  for (let page = 1; page <= 5; page++) {
    let records: CommentRecord[] = []
    let bytes: Uint8Array | null = null
    const params = commentPageParams(postId, commentSlot(page))
    try {
      bytes = await withFreshSocial((social) => social.readBytes(params), 1500)
      if (bytes)
        records = ((parseAndValidateState(parseParams(params), bytes) as any).records ?? []) as CommentRecord[]
    } catch {
      break
    }
    if (!records.length) break
    for (const rec of records) {
      const key = `${rec.authorId}/${rec.commentId}`
      const prev = merged.get(key)
      if (!prev || rec.revision > prev.revision || (rec.revision === prev.revision && JSON.stringify(rec) > JSON.stringify(prev)))
        merged.set(key, rec)
    }
    emit()
    if (bytes && bytes.length < COMMENT_PAGE_FULL_BYTES) break
  }
  emit()
  return [...merged.values()]
}

export function sortedComments(records: CommentRecord[], order: 'new' | 'old' | 'top' | 'best', scoreFor?: (r: CommentRecord) => number) {
  return sortComments(records as unknown as Record<string, unknown>[], order, scoreFor ? (r) => scoreFor(r as unknown as CommentRecord) : undefined) as unknown as CommentRecord[]
}

export function prepareCommentRecord(
  key: KeyPair,
  postId: string,
  input: { commentId: string; content: string; parentId?: string; attachment?: Record<string, unknown> },
): CommentRecord {
  return buildCommentRecord(
    commentPageParams(postId, commentSlot(1)),
    { ...input, postId },
    key,
  ) as unknown as CommentRecord
}

// Publishes a pre-signed record so a reload with a fresh guest key can still
// retry a comment that was saved before the contract write completed.
export async function publishCommentRecordAuto(
  postId: string,
  record: CommentRecord,
  journalKey?: KeyPair | null,
) {
  const social = writeSocialClient()
  let lastError: unknown
  for (let page = 1; page <= 8; page++) {
    const params = commentPageParams(postId, commentSlot(page))
    try {
      const result = await social.putRecord(params, record as unknown as Record<string, unknown>)
      if (journalKey && journalKey.publicKeyHex === record.authorId) {
        void appendJournalSafe(journalKey, 'comment.created', postRef(record.authorId, postId))
      }
      return result
    } catch (e) {
      lastError = e
      if (!isTooLarge(e)) throw e
    }
  }
  throw lastError
}

export async function addCommentAuto(
  key: KeyPair,
  postId: string,
  input: { commentId?: string; content: string; parentId?: string; attachment?: Record<string, unknown> },
) {
  const social = writeSocialClient()
  let lastError: unknown
  for (let page = 1; page <= 8; page++) {
    try {
      const result = await social.addComment(key, postId, input, commentSlot(page))
      // Journal is non-critical; do not make the comment wait on its writes.
      void appendJournalSafe(key, 'comment.created', postRef(key.publicKeyHex, postId))
      return result
    } catch (e) {
      lastError = e
      if (!isTooLarge(e)) throw e
    }
  }
  throw lastError
}

export async function editCommentAuto(
  key: KeyPair,
  postId: string,
  comment: CommentRecord,
  changes: { content?: string; deleted?: boolean },
) {
  const pages = [1, 2, 3, 4, 5]
  const results = await mapFeedReads(
    pages,
    async (social, page) => (await social.readCommentPage(postId, commentSlot(page))) as unknown as CommentRecord[],
    () => [] as CommentRecord[],
    { timeoutMs: 1200, budgetMs: 1500 },
  )
  const page = pages.find((_, i) =>
    results[i]?.some((r) => r.authorId === comment.authorId && r.commentId === comment.commentId),
  )
  if (!page) throw Error('Comment page was not found; cannot edit this comment from here.')
  return writeSocialClient().editComment(key, postId, comment.commentId, changes, commentSlot(page))
}

// ---- social graph ----

// Social-edge records are sharded per target, so the followed target list
// cannot be enumerated from the network; keep a private encrypted collection
// as the durable list (localStorage is unavailable in the website iframe).
const FOLLOWING_COLLECTION = 'following'

type FollowListEntry = { type: 'user' | 'tag'; id: string }

async function readFollowingCollection(
  key: KeyPair,
): Promise<{ revision: number; entries: FollowListEntry[] } | null> {
  const [state] = await mapFeedReads(
    [0],
    (social) => social.readCollection(key.publicKeyHex, FOLLOWING_COLLECTION),
    () => null,
    { timeoutMs: 1500, budgetMs: 1800 },
  )
  if (!state || state.visibility !== 'private' || !state.encrypted) return null
  const plain = openPrivateCollection(
    key.secretKey,
    key.publicKeyHex,
    FOLLOWING_COLLECTION,
    state.encrypted as any,
  )
  const entries = Array.isArray(plain.entries)
    ? plain.entries.filter(
        (e: any): e is FollowListEntry =>
          Boolean(e) && (e.type === 'user' || e.type === 'tag') && typeof e.id === 'string',
      )
    : []
  return { revision: typeof state.revision === 'number' ? state.revision : 0, entries }
}

export async function loadFollowingFromNetwork(
  key: KeyPair,
): Promise<{ users: string[]; tags: string[] }> {
  try {
    const current = await readFollowingCollection(key)
    if (current) {
      hydrateList(
        FOLLOWING_KEY,
        current.entries
          .filter((e) => e.type === 'user' && /^[0-9a-f]{64}$/.test(e.id))
          .map((e) => e.id),
      )
      hydrateList(
        FOLLOWING_TAGS_KEY,
        current.entries
          .filter((e) => e.type === 'tag' && /^[a-z0-9_-]{1,32}$/.test(e.id))
          .map((e) => e.id),
      )
    }
  } catch {}
  return { users: loadFollowing(), tags: loadFollowingTags() }
}

let followingSyncQueue: Promise<void> = Promise.resolve()

function queueFollowingSync(key: KeyPair, users: string[], tags: string[]) {
  const userSnapshot = [...new Set(users)].sort()
  const tagSnapshot = [...new Set(tags)].sort()
  const work = followingSyncQueue.then(async () => {
    const current = await readFollowingCollection(key).catch(() => null)
    const entries: (FollowListEntry & { addedAt: number })[] = [
      ...tagSnapshot.map((id) => ({ type: 'tag' as const, id, addedAt: Date.now() })),
      ...userSnapshot.map((id) => ({ type: 'user' as const, id, addedAt: Date.now() })),
    ]
    if (!current && entries.length === 0) return
    await saveCollectionPlain(
      key,
      FOLLOWING_COLLECTION,
      { name: '', visibility: 'private', entries },
      current?.revision ?? 0,
      false,
    )
  })
  followingSyncQueue = work.catch((e) => {
    console.warn('Following list sync failed:', e)
  })
  return work
}

// Read the current edge revision on a short-lived socket, then pass the
// revision so the shared write socket never blocks on a missing contract GET.
async function writeSocialEdge(
  key: KeyPair,
  input: { targetType: 'user' | 'tag'; targetId: string; relation: 'follow' | 'mute' | 'block'; active: boolean },
) {
  const relation = input.relation
  const records = await withFreshSocial(
    (social) =>
      social.readSocialEdges(key.publicKeyHex, input.targetType, input.targetId, relation),
    1500,
  ).catch(() => [] as Record<string, unknown>[])
  const keyId = `${relation}/${input.targetType}/${input.targetId}`
  const prev = records.find(
    (r) => `${r.relation}/${r.targetType}/${r.targetId}` === keyId,
  )
  const revision = prev ? Number(prev.revision) + 1 : 1
  return writeSocialClient().setSocialEdge(key, input, revision)
}

export async function setFollow(key: KeyPair, targetId: string, active: boolean) {
  const before = loadFollowing()
  const wasActive = before.includes(targetId)
  saveList(FOLLOWING_KEY, active ? [...before, targetId] : before.filter((x) => x !== targetId))
  try {
    await writeSocialEdge(key, {
      targetType: 'user',
      targetId,
      relation: 'follow',
      active,
    })
  } catch (e) {
    const now = loadFollowing()
    saveList(
      FOLLOWING_KEY,
      wasActive ? [...now, targetId] : now.filter((x) => x !== targetId),
    )
    throw e
  }
  void queueFollowingSync(key, loadFollowing(), loadFollowingTags()).catch(() => {})
  if (active && targetId !== key.publicKeyHex) {
    void sendNotificationBestEffort(key, {
      recipientId: targetId,
      type: 'follow',
      targetId: key.publicKeyHex,
    }).catch(() => {})
  }
}

export async function readFollowState(key: KeyPair | null, targetId: string): Promise<boolean> {
  if (!key) return loadFollowing().includes(targetId)
  try {
    const records = (await withFreshSocial(
      (social) => social.readSocialEdges(key.publicKeyHex, 'user', targetId, 'follow'),
      1500,
    )) as unknown as SocialEdgeRecord[]
    const mine = records.filter((r) => r.targetId === targetId)
    mine.sort((a, b) => b.revision - a.revision)
    const record = mine[0]
    const active = record?.active ?? false
    const following = loadFollowing()
    if (record && active !== following.includes(targetId)) {
      saveList(
        FOLLOWING_KEY,
        active ? [...following, targetId] : following.filter((x) => x !== targetId),
      )
      void queueFollowingSync(key, loadFollowing(), loadFollowingTags()).catch(() => {})
    }
    return active
  } catch {
    return loadFollowing().includes(targetId)
  }
}

export async function setTagFollow(key: KeyPair, tag: string, active: boolean) {
  const before = loadFollowingTags()
  const wasActive = before.includes(tag)
  saveList(
    FOLLOWING_TAGS_KEY,
    active ? [...before, tag] : before.filter((x) => x !== tag),
  )
  try {
    await writeSocialEdge(key, {
      targetType: 'tag',
      targetId: tag,
      relation: 'follow',
      active,
    })
  } catch (e) {
    const now = loadFollowingTags()
    saveList(
      FOLLOWING_TAGS_KEY,
      wasActive ? [...now, tag] : now.filter((x) => x !== tag),
    )
    throw e
  }
  void queueFollowingSync(key, loadFollowing(), loadFollowingTags()).catch(() => {})
}

export async function setMute(key: KeyPair, targetId: string, active: boolean) {
  await writeSocialEdge(key, { targetType: 'user', targetId, relation: 'mute', active })
  setLocalMuted(targetId, active)
}

export async function setBlock(key: KeyPair, targetId: string, active: boolean) {
  await writeSocialEdge(key, { targetType: 'user', targetId, relation: 'block', active })
  setLocalBlocked(targetId, active)
}

// ---- collections ----

function collectionSummaryKey(owner: string) {
  try {
    const raw = JSON.parse(localStorage.getItem(COLLECTIONS_KEY) || '{}')
    if (raw && typeof raw === 'object' && !Array.isArray(raw) && Array.isArray(raw[owner])) return raw[owner] as CollectionSummary[]
  } catch {}
  return [] as CollectionSummary[]
}

export function loadOwnCollections(owner: string): CollectionSummary[] {
  const all = collectionSummaryKey(owner)
  return all.length ? all : [{ id: 'bookmarks', name: 'Bookmarks', visibility: 'private' }]
}

export function saveCollectionSummary(owner: string, summary: CollectionSummary) {
  const all = collectionSummaryKey(owner)
  const next = [...all.filter((c) => c.id !== summary.id), summary]
  try {
    const raw = JSON.parse(localStorage.getItem(COLLECTIONS_KEY) || '{}')
    const map = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
    map[owner] = next
    localStorage.setItem(COLLECTIONS_KEY, JSON.stringify(map))
  } catch {}
}

export async function readCollectionState(
  owner: string,
  collectionId: string,
): Promise<CollectionState | null> {
  return (await withFreshSocial(
    (social) => social.readCollection(owner, collectionId),
    3000,
  )) as unknown as CollectionState | null
}

export async function readCollectionPlain(
  key: KeyPair,
  owner: string,
  collectionId: string,
): Promise<{
  state: CollectionState
  name: string
  description?: string
  visibility: CollectionState['visibility']
  entries: any[]
} | null> {
  const state = await readCollectionState(owner, collectionId)
  if (!state) return null
  if (state.visibility === 'private') {
    if (key.publicKeyHex !== owner) throw Error('This private collection belongs to another identity.')
    const plain = openPrivateCollection(key.secretKey, owner, collectionId, state.encrypted!)
    return {
      state,
      name: plain.name,
      description: plain.description,
      visibility: state.visibility,
      entries: plain.entries,
    }
  }
  return {
    state,
    name: state.name,
    description: state.description,
    visibility: state.visibility,
    entries: state.entries,
  }
}

export async function saveCollectionPlain(
  key: KeyPair,
  collectionId: string,
  input: { name: string; description?: string; visibility: CollectionState['visibility']; entries: unknown[] },
  previousRevision = 0,
  recordJournal = true,
) {
  const params = paramsFor.collection(key.publicKeyHex, collectionId)
  const state = buildCollectionState(
    params,
    {
      name: input.name,
      description: input.description,
      visibility: input.visibility,
      entries: input.entries as any[],
      revision: previousRevision + 1,
    },
    key,
  )
  await writeSocialClient().putDocument(params, state)
  saveCollectionSummary(key.publicKeyHex, {
    id: collectionId,
    name: input.name,
    visibility: input.visibility,
    ...(input.description ? { description: input.description } : {}),
  })
  if (recordJournal) await appendJournalSafe(key, 'collection.updated', postRef(key.publicKeyHex, collectionId))
  return state as unknown as CollectionState
}

export async function toggleBookmark(key: KeyPair, authorId: string, postId: string): Promise<boolean> {
  const existing = await readCollectionPlain(key, key.publicKeyHex, 'bookmarks').catch(() => null)
  const entries = existing?.entries ?? []
  const present = entries.some((e: any) => e?.postId === postId && e?.authorId === authorId)
  const next = present
    ? entries.filter((e: any) => !(e?.postId === postId && e?.authorId === authorId))
    : [...entries, { postId, authorId, addedAt: Date.now() }]
  await saveCollectionPlain(
    key,
    'bookmarks',
    { name: 'Bookmarks', visibility: 'private', entries: next },
    existing?.state.revision ?? 0,
  )
  return !present
}

export async function addToPublicCollection(
  key: KeyPair,
  collectionId: string,
  postId: string,
): Promise<{ added: boolean }> {
  const existing = await readCollectionPlain(key, key.publicKeyHex, collectionId)
  if (!existing) throw Error('Collection not found.')
  if (existing.visibility === 'private') throw Error('Private collections are edited from their own compositor.')
  const entries = existing.entries as CollectionEntry[]
  const present = entries.some((e) => e.postId === postId)
  const next = present
    ? entries.filter((e) => e.postId !== postId)
    : [...entries, { postId, addedAt: Date.now(), position: String(Date.now()).padStart(16, '0') + entries.length }]
  await saveCollectionPlain(
    key,
    collectionId,
    { name: existing.name, description: existing.description, visibility: existing.visibility, entries: next },
    existing.state.revision,
  )
  return { added: !present }
}

// ---- notifications ----

export async function sendNotificationBestEffort(
  key: KeyPair,
  input: {
    recipientId: string
    type: NotificationRecord['type']
    targetId: string
  },
): Promise<boolean> {
  if (input.recipientId === key.publicKeyHex) return true
  for (const segment of [monthSegment(0, 1), monthSegment(0, 2), monthSegment(0, 3)]) {
    try {
      await backgroundSocialClient().sendNotification(key, segment, input)
      return true
    } catch (e) {
      if (isTooLarge(e)) continue
      return false
    }
  }
  return false
}

export async function readOwnNotifications(userId: string): Promise<NotificationRecord[]> {
  const chunks = await mapFeedReads(
    recentSegments(6),
    async (social, segment) =>
      (await social.readNotifications(userId, segment)) as unknown as NotificationRecord[],
    () => [] as NotificationRecord[],
    { timeoutMs: 1000, budgetMs: 2000 },
  )
  const seen = new Map<string, NotificationRecord>()
  for (const records of chunks) {
    for (const rec of records) seen.set(`${rec.senderId}/${rec.eventId}`, rec)
  }
  return [...seen.values()].sort((a, b) => b.createdAt - a.createdAt)
}

// ---- private messages ----

export async function sendPrivateMessageBestEffort(
  key: KeyPair,
  recipientId: string,
  plaintext: string,
) {
  if (!plaintext.trim()) throw Error('Message cannot be empty.')
  const social = writeSocialClient()
  // Prekey lookup is a missing-contract GET for new recipients; do it on a
  // short-lived socket so it cannot stall the shared write queue.
  const bundle = await withFreshSocial(
    (client) => client.readPrekeyBundle(recipientId),
    1500,
  ).catch(() => null)
  let lastError: unknown
  for (const segment of [monthSegment(0, 1), monthSegment(0, 2), monthSegment(0, 3)]) {
    try {
      const result = await social.sendPrivateMessage(
        key,
        segment,
        { recipientId, plaintext: plaintext.trim(), messageId: randomId() },
        bundle ? { prekeyBundle: bundle } : undefined,
      )
      const record = result.record as unknown as PrivateMessageRecord
      saveSentMessage(key, record, plaintext.trim())
      await sendNotificationBestEffort(key, {
        recipientId,
        type: 'message',
        targetId: key.publicKeyHex,
      })
      return record
    } catch (e) {
      lastError = e
      if (!isTooLarge(e)) throw e
    }
  }
  throw lastError
}

export function readOwnSentMessages(key: KeyPair) {
  return readSentMessages(key)
}

export async function readOwnMessages(key: KeyPair, userId: string) {
  const segments = recentSegments(6)
  const states = await mapFeedReads(
    segments,
    (social, segment) => social.read(paramsFor.private(userId, segment)),
    () => null,
    { timeoutMs: 900, budgetMs: 2000 },
  )
  const seen = new Map<string, { record: PrivateMessageRecord; plaintext: string }>()
  try {
    const { items } = await withFreshSocial(
      (social) =>
        social.decryptPrivateInboxSegments(
          key,
          userId,
          segments.map((segment, i) => ({ segment, state: states[i] })),
          { prekeyStore: prekeyStoreFor(userId) },
        ),
      5000,
    )
    for (const item of items) {
      const record = item.record as unknown as PrivateMessageRecord
      seen.set(`${record.senderId}/${record.messageId}`, { record, plaintext: item.plaintext })
    }
  } catch {
    // Offline/failed segments keep whatever was already read; UI reports empty inbox.
  }
  return [...seen.values()].sort((a, b) => b.record.createdAt - a.record.createdAt)
}

// ---- moderation ----

export async function readModerationAll(providers: string[]): Promise<{
  summary: ModerationSummary
  records: ModerationRecord[]
}> {
  const chunks = await mapFeedReads(
    [...new Set(providers)],
    async (social, provider) => (await social.readModeration(provider)) as unknown as ModerationRecord[],
    () => [] as ModerationRecord[],
    { timeoutMs: 1000, budgetMs: 1800 },
  )
  const records = chunks.flat()
  return { summary: summarizeModeration(records as unknown as Record<string, unknown>[]), records }
}

export function moderationState(summary: ModerationSummary, targetId: string) {
  const labels = summary.labels[targetId] ?? []
  const filters = summary.filters.filter((f) => f.targetId === targetId)
  const actions = filters.map((f) => f.action as string)
  return {
    labels,
    hidden: isTargetHidden(summary, targetId),
    warn: actions.includes('warn'),
    blur: actions.includes('blur'),
  }
}

export async function reportTarget(
  key: KeyPair,
  providerId: string,
  targetId: string,
  reason: string,
  label?: string,
) {
  return writeSocialClient().putModerationRecord(key, providerId, {
    kind: 'report',
    targetId,
    ...(label ? { label } : {}),
    ...(reason.trim() ? { reason: reason.trim().slice(0, 512) } : {}),
  })
}

// ---- handles ----

export async function resolveHandleQuery(query: string): Promise<{ owner: string; handle: string } | null> {
  const clean = query.trim().replace(/^@/, '')
  if (!/^[a-z0-9_]{3,32}(?:~[0-9a-f]{4})?$/.test(clean)) return null
  try {
    const name = clean.includes('~') ? clean.slice(0, clean.indexOf('~')) : clean
    const state = await withFreshSocial((social) => social.read(paramsFor.handle(name)), 1500)
    if (!state) return null
    const claim = resolveHandleClaim(state.records as any[], clean) as { owner?: string; handle?: string } | null
    if (!claim?.owner) return null
    return { owner: claim.owner, handle: claim.handle ?? name }
  } catch {
    return null
  }
}

// ---- misc ----

export function sameAuthor(a: IdentityState | null | undefined, id: string) {
  return !!a && a.publicKey === id
}

export function mentionsOf(text: string) {
  return extractMentions(text)
}

export function formatHandle(id: string) {
  return id.slice(0, 8) + '…'
}

export function shortTime(at: number) {
  if (!Number.isFinite(at) || at <= 0) return ''
  const diff = Date.now() - at
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return new Date(at).toLocaleDateString()
}
