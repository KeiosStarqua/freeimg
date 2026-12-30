// Contract parameters, limits and ID helpers for the Freeimg social protocol.
import { canonicalBytes, parseCanonicalJson } from './canonical.ts'
import { PREKEY_BUNDLE_SIG_DOMAIN, b64uEncode, randomBytes, shardFor } from './crypto.ts'
import { ProtocolError } from './errors.ts'

export const SOCIAL_WASM_CODE_HASH_HEX =
  'b1877167b44e0854767e510937ca705269bb3d58ef843ed6873ed3c00daaec5f'
export const SOCIAL_WASM_CODE_HASH = hexToBytes(SOCIAL_WASM_CODE_HASH_HEX)
export const VIEW_WASM_CODE_HASH_HEX =
  'f70091f7236a7e092eec73f983a2da4df5eac8c9d97b91c40f33c3872473c5ff'
export const VIEW_WASM_CODE_HASH = hexToBytes(VIEW_WASM_CODE_HASH_HEX)

export const TAGS = Object.freeze({
  identity: 'fimgur.identity.v1',
  handle: 'fimgur.handle.v1',
  post: 'fimgur.post.v1',
  collection: 'fimgur.collection.v1',
  release: 'fimgur.release.v1',
  discovery: 'fimgur.discovery.v1',
  journal: 'fimgur.journal.v1',
  comment: 'fimgur.comment.v1',
  vote: 'fimgur.vote.v1',
  view: 'fimgur.view.v1',
  social: 'fimgur.social.v1',
  notification: 'fimgur.notification.v1',
  private: 'fimgur.private.v1',
  moderation: 'fimgur.moderation.v1',
  'public-feed': 'fimgur.public-feed.v1',
})

export type Kind = keyof typeof TAGS

export const CAPS: Record<Kind, number> = Object.freeze({
  identity: 32 * 1024,
  handle: 8 * 1024,
  post: 256 * 1024,
  journal: 256 * 1024,
  comment: 512 * 1024,
  vote: 1024 * 1024,
  view: 512 * 1024,
  collection: 256 * 1024,
  social: 256 * 1024,
  discovery: 512 * 1024,
  notification: 256 * 1024,
  private: 256 * 1024,
  moderation: 256 * 1024,
  release: 64 * 1024,
  'public-feed': 512 * 1024,
})

export const RECORD_LOG_KINDS: ReadonlySet<Kind> = new Set([
  'handle',
  'journal',
  'comment',
  'vote',
  'view',
  'social',
  'notification',
  'private',
  'moderation',
  'public-feed',
])

export const SIGNATURE_DOMAINS = Object.freeze({
  identityDevice: 'fimgur.identity-device.v1',
  handleClaim: 'fimgur.handle-claim.v1',
  journalEntry: 'fimgur.journal-entry.v1',
  comment: 'fimgur.comment.v1',
  vote: 'fimgur.vote.v1',
  view: 'fimgur.view.v1',
  socialEdge: 'fimgur.social-edge.v1',
  notification: 'fimgur.notification.v1',
  privateMessage: 'fimgur.private-message.v1',
  prekeyBundle: PREKEY_BUNDLE_SIG_DOMAIN,
  moderationRecord: 'fimgur.moderation-record.v1',
  publicFeedEntry: 'fimgur.public-feed-entry.v1',
})

export interface DecodedParams {
  kind: Kind
  tag: string
  args: string[]
  raw: Uint8Array
}

export function isHex(s: unknown, len: number): s is string {
  return typeof s === 'string' && s.length === len && /^[0-9a-f]*$/.test(s)
}
export function isPubKey(s: unknown): s is string {
  return isHex(s, 64)
}
export function isSig(s: unknown): s is string {
  return isHex(s, 128)
}
export function isToken(s: unknown, min = 1, max = Number.MAX_SAFE_INTEGER): s is string {
  return typeof s === 'string' && s.length >= min && s.length <= max && /^[A-Za-z0-9_.:-]*$/.test(s)
}
export function isShortId(s: unknown): s is string {
  return isToken(s, 1, 64)
}
export function isTag(s: unknown): s is string {
  return typeof s === 'string' && /^[a-z0-9_-]{1,32}$/.test(s)
}
export function isHandle(s: unknown): s is string {
  return typeof s === 'string' && /^[a-z0-9_]{3,32}$/.test(s)
}
export function isShard(s: unknown): s is string {
  return isHex(s, 2)
}
export function isFeedDay(s: unknown): s is string {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const year = Number(s.slice(0, 4))
  const month = Number(s.slice(5, 7))
  const day = Number(s.slice(8, 10))
  return year >= 1970 && month >= 1 && month <= 12 && day >= 1 && day <= 31
}
export function isFeedShard(s: unknown): s is string {
  return s === '00' || s === '01' || s === '02' || s === '03'
}
export function isDigits(s: unknown, min: number, max: number): s is string {
  return typeof s === 'string' && s.length >= min && s.length <= max && /^[0-9]+$/.test(s)
}
export function isSegment(s: unknown): s is string {
  if (typeof s !== 'string' || !s || s.length > 48) return false
  const parts = s.split('/')
  if (parts.length < 1 || parts.length > 2) return false
  return parts.every((p) => p.length >= 1 && p.length <= 24 && p !== '.' && p !== '..' && /^[A-Za-z0-9_.-]+$/.test(p))
}
export function isProtocolName(s: unknown): s is string {
  return typeof s === 'string' && /^[a-z0-9._-]{1,64}$/.test(s)
}

export const DISCOVERY_KINDS = ['latest', 'trending', 'top', 'tag', 'search'] as const

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return out
}

const TAG_TO_KIND: Record<string, Kind> = Object.fromEntries(
  Object.entries(TAGS).map(([kind, tag]) => [tag, kind as Kind]),
)

export function parseParams(raw: Uint8Array): DecodedParams {
  if (!raw.length || raw.length > 1024) throw new ProtocolError('INVALID', 'Invalid contract parameters size')
  const value = parseCanonicalJson(raw)
  if (!Array.isArray(value) || value.length < 1) throw new ProtocolError('INVALID', 'Invalid contract parameters')
  const parts: string[] = value.map((v) => {
    if (typeof v !== 'string') throw new ProtocolError('INVALID', 'Contract parameters must be strings')
    return v
  })
  const tag = parts[0]
  const kind = TAG_TO_KIND[tag]
  if (!kind) throw new ProtocolError('UNSUPPORTED', 'Unknown Freeimg contract kind')
  const args = parts.slice(1)
  if (!checkArgs(kind, args)) throw new ProtocolError('INVALID', 'Malformed contract parameters')
  return { kind, tag, args, raw }
}

function checkArgs(kind: Kind, args: string[]): boolean {
  switch (kind) {
    case 'identity':
      return args.length === 1 && isPubKey(args[0])
    case 'handle':
      return args.length === 1 && isHandle(args[0])
    case 'post':
      return args.length === 2 && isPubKey(args[0]) && isShortId(args[1])
    case 'collection':
      return args.length === 2 && isPubKey(args[0]) && isShortId(args[1])
    case 'release':
      return args.length === 2 && isProtocolName(args[0]) && isPubKey(args[1])
    case 'discovery':
      return (
        args.length === 4 &&
        (DISCOVERY_KINDS as readonly string[]).includes(args[0]) &&
        isPubKey(args[1]) &&
        isToken(args[2], 1, 96) &&
        isShard(args[3])
      )
    case 'journal':
      return args.length === 2 && isPubKey(args[0]) && isSegment(args[1])
    case 'comment':
      return (
        args.length === 4 &&
        isShortId(args[0]) &&
        isDigits(args[1], 1, 12) &&
        isShard(args[2]) &&
        isSegment(args[3])
      )
    case 'vote':
      return args.length === 2 && isToken(args[0], 1, 160) && isShard(args[1])
    case 'view':
      return (
        args.length === 4 &&
        isToken(args[0], 1, 160) &&
        isDigits(args[1], 1, 12) &&
        isShard(args[2]) &&
        isSegment(args[3])
      )
    case 'social':
      return args.length === 2 && isPubKey(args[0]) && isShard(args[1])
    case 'notification':
    case 'private':
      return args.length === 2 && isPubKey(args[0]) && isSegment(args[1])
    case 'moderation':
      return args.length === 1 && isPubKey(args[0])
    case 'public-feed':
      return args.length === 2 && isFeedDay(args[0]) && isFeedShard(args[1])
  }
}

function build(tag: string, args: string[]): Uint8Array {
  const bytes = canonicalBytes([tag, ...args])
  parseParams(bytes)
  return bytes
}

export const paramsFor = Object.freeze({
  identity: (rootPublicKey: string) => build(TAGS.identity, [rootPublicKey]),
  handle: (handle: string) => build(TAGS.handle, [handle]),
  post: (authorId: string, postId: string) => build(TAGS.post, [authorId, postId]),
  collection: (owner: string, collectionId: string) => build(TAGS.collection, [owner, collectionId]),
  release: (protocol: string, authority: string) => build(TAGS.release, [protocol, authority]),
  discovery: (index: string, publisher: string, bucket: string, shard: string) =>
    build(TAGS.discovery, [index, publisher, bucket, shard]),
  journal: (userId: string, segment: string) => build(TAGS.journal, [userId, segment]),
  comment: (postId: string, epoch: string | number, shard: string, segment: string) =>
    build(TAGS.comment, [postId, String(epoch), shard, segment]),
  vote: (targetId: string, shard: string) => build(TAGS.vote, [targetId, shard]),
  view: (postId: string, epoch: string | number, shard: string, segment: string) =>
    build(TAGS.view, [postId, String(epoch), shard, segment]),
  social: (userId: string, shard: string) => build(TAGS.social, [userId, shard]),
  notification: (userId: string, segment: string) => build(TAGS.notification, [userId, segment]),
  private: (userId: string, segment: string) => build(TAGS.private, [userId, segment]),
  moderation: (providerId: string) => build(TAGS.moderation, [providerId]),
  publicFeed: (day: string, shard: string) => build(TAGS['public-feed'], [day, shard]),
})

/** UTC day key (YYYY-MM-DD) for a public-feed epoch. */
export function publicFeedDay(date: Date | number = Date.now()): string {
  const d = typeof date === 'number' ? new Date(date) : date
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

/** Deterministic author shard (00..03) for the sharded global public feed. */
export function publicFeedShard(authorId: string): string {
  const first = parseInt(shardFor(authorId).slice(0, 2), 16)
  return String(first % 4).padStart(2, '0')
}

export function publicFeedShards(): string[] {
  return ['00', '01', '02', '03']
}

/** Base64url token ID generator (safe for all *Id fields). */
export function randomId(bytes = 12): string {
  return b64uEncode(randomBytes(bytes))
}

/** Deterministic comment-page coordinates for new records. */
export function commentPageParams(postId: string, slot: { epoch?: number; shard?: string; segment?: string } = {}) {
  const epoch = slot.epoch ?? 0
  const shard = slot.shard ?? '00'
  const segment = slot.segment ?? '00001'
  return paramsFor.comment(postId, epoch, shard, segment)
}

export function voteShard(voterId: string): string {
  return shardFor(voterId)
}

export function voteBucketParams(targetId: string, voterId: string) {
  return paramsFor.vote(targetId, voteShard(voterId))
}

/** 30-minute client-side replay window for view receipts (configurable per caller). */
export const DEFAULT_VIEW_DEDUPE_MS = 30 * 60 * 1000

/** 16 view shards (00..0f): sha256(viewId)[0] % 16. */
export function viewShard(viewId: string): string {
  const first = parseInt(shardFor(viewId).slice(0, 2), 16)
  return (first % 16).toString(16).padStart(2, '0')
}

export function viewShards(): string[] {
  const out: string[] = []
  for (let i = 0; i < 16; i++) out.push(i.toString(16).padStart(2, '0'))
  return out
}

/** Deterministic view-page coordinates; shard defaults to the viewId bucket. */
export function viewPageParams(
  postId: string,
  slot: { viewId?: string; epoch?: string | number; shard?: string; segment?: string } = {},
) {
  const shard = slot.shard ?? (slot.viewId ? viewShard(slot.viewId) : '00')
  return paramsFor.view(postId, slot.epoch ?? 0, shard, slot.segment ?? '00001')
}

export type SocialRelation = 'follow' | 'block' | 'mute'

export function socialShard(
  targetType: 'user' | 'tag',
  targetId: string,
  relation: SocialRelation = 'follow',
): string {
  return shardFor(`${relation}:${targetType}:${targetId}`)
}

export function socialGraphParams(
  userId: string,
  targetType: 'user' | 'tag',
  targetId: string,
  relation: SocialRelation = 'follow',
) {
  return paramsFor.social(userId, socialShard(targetType, targetId, relation))
}
