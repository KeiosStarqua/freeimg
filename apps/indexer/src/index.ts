#!/usr/bin/env node
// Freeimg discovery indexer: verifies public posts from source latest indexes
// and publishes signed ranked discovery states under its own publisher key.
import { realpathSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  FreenetSocialTransport,
  FreeimgSocial,
  bytesToHex,
  canonicalJson,
  discoveryEntryFromPost,
  generateKeyPair,
  hexToBytes,
  isPubKey,
  isShortId,
  isTag,
  keyPairFromSeed,
  mergePublicFeedRecords,
  openFreenetWs,
  paramsFor,
  publicFeedDay,
  publicFeedShards,
  trendingScoreMilli,
} from '@freeimg/protocol'
import type { KeyPair } from '@freeimg/protocol'

type Obj = Record<string, unknown>

export interface IndexerOptions {
  social: FreeimgSocial
  publisherKey: KeyPair
  sources?: string[]
  feedDays?: number
  tags?: string[]
  maxPosts?: number
  computeTallies?: boolean
  now?: number
}

export interface IndexerError {
  stage: string
  source?: string
  authorId?: string
  postId?: string
  index?: string
  bucket?: string
  message: string
}

export interface PublishedBucket {
  index: string
  bucket: string
  entries: number
  revision: number
}

export interface IndexerSummary {
  publisher: string
  sources: string[]
  posts: number
  published: PublishedBucket[]
  errors: IndexerError[]
}

export interface IndexerClient {
  social: FreeimgSocial
  transport: FreenetSocialTransport
  close: () => void
}

interface IndexedPost {
  post: Obj
  authorId: string
  postId: string
  title: string
  tags: string[]
  createdAt: number
  revision: number
  up: number
  down: number
  comments: number
  views: number
  trendingScore: number
  topScore: number
}

interface VerifiedPost {
  post: Obj
  authorId: string
  postId: string
  title: string
  tags: string[]
  createdAt: number
  revision: number
}

interface BucketSpec {
  index: 'latest' | 'trending' | 'top' | 'tag' | 'search'
  bucket: string
  items: IndexedPost[]
  score: (item: IndexedPost) => number
  compare: (a: IndexedPost, b: IndexedPost) => number
}

const HOUR_MS = 3_600_000
const DEFAULT_MAX_ENTRIES = 200
const MAX_ENTRIES = 1024
const CONCURRENCY = 6
const COMMENT_PAGES = 3

export function postRef(authorId: string, postId: string): string {
  return `${authorId}:${postId}`
}

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}

function isTooLarge(e: unknown): boolean {
  const code = (e as { code?: unknown } | null)?.code
  if (code === 'TOO_LARGE') return true
  return /exceeds .*bytes limit/i.test(errorMessage(e))
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length)
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const i = next++
      if (i >= items.length) return
      results[i] = await fn(items[i])
    }
  })
  await Promise.all(workers)
  return results
}

function keyOf(authorId: string, postId: string): string {
  return `${authorId}/${postId}`
}

function compareKeys(ka: string, kb: string): number {
  return ka < kb ? -1 : ka > kb ? 1 : 0
}

function sortEntries(entries: Obj[]): Obj[] {
  return [...entries].sort((a, b) => {
    const ka = keyOf(String(a.authorId), String(a.postId))
    const kb = keyOf(String(b.authorId), String(b.postId))
    return compareKeys(ka, kb)
  })
}

function sameEntries(a: unknown, b: unknown): boolean {
  try {
    return canonicalJson(a) === canonicalJson(b)
  } catch {
    return false
  }
}

export async function indexerClient({
  peerPort = 7509,
  wasmPath,
  viewWasmPath,
}: { peerPort?: number | string; wasmPath?: string; viewWasmPath?: string } = {}): Promise<IndexerClient> {
  const path =
    wasmPath ??
    fileURLToPath(
      new URL('../../../packages/contract-artifacts/dist/freeimg-social-object.wasm', import.meta.url),
    )
  const viewPath =
    viewWasmPath ??
    fileURLToPath(
      new URL('../../../packages/contract-artifacts/dist/freeimg-view-object.wasm', import.meta.url),
    )
  const wasm = new Uint8Array(await readFile(path))
  const viewWasm = new Uint8Array(await readFile(viewPath))
  const port = Number(peerPort)
  const transport = new FreenetSocialTransport({
    wasm,
    viewWasm,
    connect: () => openFreenetWs(`ws://127.0.0.1:${port}/v1/contract/command`, { timeoutMs: 9000 }),
    timeoutMs: 30_000,
  })
  const social = new FreeimgSocial(transport)
  return {
    social,
    transport,
    close: () => transport.resetClient(),
  }
}

async function publishBucket({
  social,
  publisherKey,
  errors,
  index,
  bucket,
  ranked,
  scoreOf,
  maxEntries,
}: {
  social: FreeimgSocial
  publisherKey: KeyPair
  errors: IndexerError[]
  index: string
  bucket: string
  ranked: IndexedPost[]
  scoreOf: (item: IndexedPost) => number
  maxEntries: number
}): Promise<PublishedBucket | null> {
  const params = paramsFor.discovery(index, publisherKey.publicKeyHex, bucket, '00')
  let existing: Obj | null = null
  try {
    existing = await social.readDiscoveryIndex(params)
  } catch (e) {
    errors.push({ stage: 'read-index', index, bucket, message: errorMessage(e) })
    return null
  }

  const top = ranked.slice(0, maxEntries)
  if (!top.length) return null

  const buildEntries = (list: IndexedPost[]): Obj[] => {
    const entries = list.map((p) => {
      const items = Array.isArray(p.post.items) ? (p.post.items as Obj[]) : []
      const ref = items[0] && typeof items[0] === 'object' ? (items[0].reference as Obj | undefined) : undefined
      return discoveryEntryFromPost(p.post as any, scoreOf(p), ref)
    })
    return sortEntries(entries)
  }

  let count = top.length
  while (count >= 1) {
    const entries = buildEntries(top.slice(0, count))
    if (existing && sameEntries(existing.entries, entries)) return null
    const revision = (typeof existing?.revision === 'number' ? existing.revision : 0) + 1
    try {
      await social.publishDiscoveryIndex(publisherKey, params, { entries, revision })
      return { index, bucket, entries: count, revision }
    } catch (e) {
      if (isTooLarge(e) && count > 1) {
        count = Math.floor(count / 2)
        continue
      }
      errors.push({ stage: 'publish', index, bucket, message: errorMessage(e) })
      return null
    }
  }
  return null
}

export async function runIndexerOnce(options: IndexerOptions): Promise<IndexerSummary> {
  const { social, publisherKey, computeTallies = true } = options
  const now = options.now ?? Date.now()
  const sources = [...new Set(options.sources ?? [])]
  const rawMax = Number(options.maxPosts ?? DEFAULT_MAX_ENTRIES)
  const maxEntries = Math.min(MAX_ENTRIES, Math.max(1, Number.isFinite(rawMax) ? Math.floor(rawMax) : DEFAULT_MAX_ENTRIES))
  const allowedTags =
    options.tags && options.tags.length ? [...new Set(options.tags.filter(isTag))] : null
  const errors: IndexerError[] = []
  const published: PublishedBucket[] = []

  const refs = new Map<string, { authorId: string; postId: string; postRevision: number }>()
  const feedDaysRaw = Number(options.feedDays ?? 2)
  const feedDays = Math.min(31, Math.max(0, Number.isFinite(feedDaysRaw) ? Math.floor(feedDaysRaw) : 2))
  const addRef = (authorId: unknown, postId: unknown, rev: unknown) => {
    if (typeof authorId !== 'string' || !isPubKey(authorId)) return
    if (typeof postId !== 'string' || !isShortId(postId)) return
    if (typeof rev !== 'number' || !Number.isSafeInteger(rev) || rev < 1) return
    const key = keyOf(authorId, postId)
    const prev = refs.get(key)
    if (!prev || rev > prev.postRevision) refs.set(key, { authorId, postId, postRevision: rev })
  }
  if (feedDays > 0) {
    const slots: { day: string; shard: string }[] = []
    for (let i = 0; i < feedDays; i++) {
      const day = publicFeedDay(now - i * 86_400_000)
      for (const shard of publicFeedShards()) slots.push({ day, shard })
    }
    const feedRecords: Obj[] = []
    await mapLimit(slots, CONCURRENCY, async ({ day, shard }) => {
      try {
        const records = await social.readPublicFeedShard(day, shard)
        for (const record of records) feedRecords.push(record)
      } catch (e) {
        errors.push({ stage: 'feed', message: `${day}/${shard}: ${errorMessage(e)}` })
      }
    })
    for (const record of mergePublicFeedRecords(feedRecords)) addRef(record.authorId, record.postId, record.postRevision)
  }
  await mapLimit(sources, CONCURRENCY, async (source) => {
    let state: Obj | null = null
    try {
      state = await social.readDiscoveryIndex(paramsFor.discovery('latest', source, 'all', '00'))
    } catch (e) {
      errors.push({ stage: 'source', source, message: errorMessage(e) })
      return
    }
    if (!state || !Array.isArray(state.entries)) return
    for (const raw of state.entries) {
      if (!raw || typeof raw !== 'object') continue
      const e = raw as Obj
      addRef(e.authorId, e.postId, e.postRevision)
    }
  })

  const verified = await mapLimit([...refs.values()], CONCURRENCY, async (ref): Promise<VerifiedPost | null> => {
    let post: Obj | null = null
    try {
      post = await social.readPost(ref.authorId, ref.postId)
    } catch (e) {
      errors.push({ stage: 'post', authorId: ref.authorId, postId: ref.postId, message: errorMessage(e) })
      return null
    }
    if (!post) return null
    if (post.status !== 'active' || post.visibility !== 'public') return null
    const tags = Array.isArray(post.tags)
      ? post.tags.filter((t): t is string => typeof t === 'string' && isTag(t))
      : []
    if (allowedTags && !tags.some((t) => allowedTags.includes(t))) return null
    return {
      post,
      authorId: ref.authorId,
      postId: ref.postId,
      title: typeof post.title === 'string' ? post.title : '',
      tags,
      createdAt: typeof post.createdAt === 'number' ? post.createdAt : 0,
      revision: typeof post.revision === 'number' ? post.revision : 1,
    }
  })

  const verifiedPosts = verified.filter((v): v is VerifiedPost => v !== null)

  const items = await mapLimit(verifiedPosts, CONCURRENCY, async (v): Promise<IndexedPost> => {
    let up = 0
    let down = 0
    let comments = 0
    let views = 0
    if (computeTallies) {
      try {
        const tally = await social.readVoteTally(postRef(v.authorId, v.postId))
        up = tally.up
        down = tally.down
      } catch (e) {
        errors.push({ stage: 'votes', authorId: v.authorId, postId: v.postId, message: errorMessage(e) })
      }
      const records = new Map<string, Obj>()
      let failure: unknown = null
      for (let page = 1; page <= COMMENT_PAGES; page++) {
        const segment = String(page).padStart(5, '0')
        try {
          const recs = await social.readCommentPage(v.postId, { epoch: 0, shard: '00', segment })
          for (const raw of recs) {
            if (!raw || typeof raw !== 'object') continue
            const r = raw as Obj
            if (r.postId !== v.postId) continue
            const key = keyOf(String(r.authorId), String(r.commentId))
            const prev = records.get(key)
            if (!prev) {
              records.set(key, r)
              continue
            }
            const prevRev = typeof prev.revision === 'number' ? prev.revision : 0
            const curRev = typeof r.revision === 'number' ? r.revision : 0
            if (curRev > prevRev || (curRev === prevRev && JSON.stringify(r) > JSON.stringify(prev))) {
              records.set(key, r)
            }
          }
        } catch (e) {
          if (failure === null) failure = e
        }
      }
      if (failure !== null) {
        errors.push({ stage: 'comments', authorId: v.authorId, postId: v.postId, message: errorMessage(failure) })
      }
      comments = [...records.values()].filter((r) => r.deleted !== true).length
      try {
        views = (await social.readViewCount(postRef(v.authorId, v.postId))).count
      } catch (e) {
        errors.push({ stage: 'views', authorId: v.authorId, postId: v.postId, message: errorMessage(e) })
      }
    }
    const ageHours = Math.max(0, now - v.createdAt) / HOUR_MS
    const trendingScore = trendingScoreMilli(up, down, comments, ageHours)
    const topScore = Math.max(0, Math.round((up - down + 0.5 * comments) * 1000))
    return { ...v, up, down, comments, views, trendingScore, topScore }
  })

  items.sort((a, b) => compareKeys(keyOf(a.authorId, a.postId), keyOf(b.authorId, b.postId)))

  const byScore = (pick: (p: IndexedPost) => number) => (a: IndexedPost, b: IndexedPost) => {
    const d = pick(b) - pick(a)
    if (d) return d
    if (b.createdAt !== a.createdAt) return b.createdAt - a.createdAt
    return compareKeys(keyOf(a.authorId, a.postId), keyOf(b.authorId, b.postId))
  }
  const newest = (a: IndexedPost, b: IndexedPost) => {
    if (b.createdAt !== a.createdAt) return b.createdAt - a.createdAt
    return compareKeys(keyOf(a.authorId, a.postId), keyOf(b.authorId, b.postId))
  }
  const trendingCompare = byScore((p) => p.trendingScore)
  const topCompare = byScore((p) => p.topScore)

  const buckets: BucketSpec[] = [
    { index: 'latest', bucket: 'all', items, score: (p) => p.trendingScore, compare: newest },
    { index: 'trending', bucket: 'all', items, score: (p) => p.trendingScore, compare: trendingCompare },
    { index: 'top', bucket: 'all', items, score: (p) => p.topScore, compare: topCompare },
    // Popular bucket under index 'top': scoreEstimate = viewCount * 1000.
    {
      index: 'top',
      bucket: 'popular',
      items: items.filter((p) => p.views > 0),
      score: (p) => p.views * 1000,
      compare: byScore((p) => p.views),
    },
  ]

  const tagSet = new Set<string>()
  for (const item of items) {
    for (const tag of item.tags) {
      if (!allowedTags || allowedTags.includes(tag)) tagSet.add(tag)
    }
  }
  for (const tag of [...tagSet].sort()) {
    buckets.push({
      index: 'tag',
      bucket: tag,
      items: items.filter((p) => p.tags.includes(tag)),
      score: (p) => p.trendingScore,
      compare: trendingCompare,
    })
  }

  const tokenPosts = new Map<string, Set<string>>()
  const byKey = new Map(items.map((p) => [keyOf(p.authorId, p.postId), p]))
  for (const item of items) {
    const tokens = new Set<string>()
    const addToken = (t: string) => {
      if (/^[a-z0-9_-]{1,32}$/.test(t)) tokens.add(t)
    }
    for (const raw of item.title.toLowerCase().split(/[^a-z0-9_-]+/)) addToken(raw)
    for (const tag of item.tags) addToken(tag.toLowerCase())
    for (const token of tokens) {
      let set = tokenPosts.get(token)
      if (!set) {
        set = new Set()
        tokenPosts.set(token, set)
      }
      set.add(keyOf(item.authorId, item.postId))
    }
  }
  for (const token of [...tokenPosts.keys()].sort()) {
    const postKeys = tokenPosts.get(token)!
    const list = [...postKeys].map((k) => byKey.get(k)).filter((p): p is IndexedPost => p !== undefined)
    buckets.push({
      index: 'search',
      bucket: token,
      items: list,
      score: (p) => p.trendingScore,
      compare: trendingCompare,
    })
  }

  for (const spec of buckets) {
    if (!spec.items.length) continue
    const ranked = [...spec.items].sort(spec.compare)
    const result = await publishBucket({
      social,
      publisherKey,
      errors,
      index: spec.index,
      bucket: spec.bucket,
      ranked,
      scoreOf: spec.score,
      maxEntries,
    })
    if (result) published.push(result)
  }

  return {
    publisher: publisherKey.publicKeyHex,
    sources,
    posts: items.length,
    published,
    errors,
  }
}

export class Indexer {
  options: IndexerOptions

  constructor(options: IndexerOptions) {
    this.options = options
  }

  runOnce(): Promise<IndexerSummary> {
    return runIndexerOnce(this.options)
  }
}

// ---- CLI ----

interface CliArgs {
  help: boolean
  peerPort?: string
  keyFile?: string
  config?: string
  sources: string[]
  interval?: string
  maxPosts?: string
  feedDays?: string
  noTallies: boolean
}

interface LoadedConfig {
  sources?: string[]
  tags?: string[]
  intervalSeconds?: number
  maxPosts?: number
  feedDays?: number
  computeTallies?: boolean
  publisherKey?: unknown
}

function usage(): string {
  return `Freeimg discovery indexer (@freeimg/indexer)
  node apps/indexer/src/index.ts --key-file <path> [--source <pubkey>] [options]

Options:
  --peer-port <port>    Local Freenet peer port (default: FREENET_PORT or 7509)
  --key-file <path>     Publisher key file (JSON {"seed":"<64 hex>"} or raw 64 hex);
                        created mode 0600 when missing
  --source <pubkey>     Extra source publisher/identity pubkey to read latest index from (repeatable)
  --feed-days <n>       Days of global public feed to read (default 2; 0 disables)
  --config <file>       JSON config {sources, feedDays, tags, intervalSeconds, maxPosts, computeTallies, publisherKey}
  --interval <seconds>  Loop interval in seconds; 0 or omitted runs once
  --max-posts <n>       Max entries per bucket (default 200, max 1024)
  --no-tallies          Skip vote tally and comment count reads
  --help                Show this help

Summary JSON (stdout): {"publisher","sources","posts","published","errors"}`
}

function parseCliArgs(argv: string[]): CliArgs {
  const out: CliArgs = { help: false, sources: [], noTallies: false }
  if (argv.includes('--help') || argv.includes('-h')) {
    out.help = true
    return out
  }
  const value = (i: number, name: string): string => {
    const v = argv[i + 1]
    if (v === undefined || v.startsWith('--')) throw new Error(`Missing value for --${name}`)
    return v
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--no-tallies') out.noTallies = true
    else if (a === '--peer-port') {
      out.peerPort = value(i, 'peer-port')
      i++
    } else if (a === '--key-file') {
      out.keyFile = value(i, 'key-file')
      i++
    } else if (a === '--config') {
      out.config = value(i, 'config')
      i++
    } else if (a === '--source') {
      out.sources.push(value(i, 'source'))
      i++
    } else if (a === '--interval') {
      out.interval = value(i, 'interval')
      i++
    } else if (a === '--max-posts') {
      out.maxPosts = value(i, 'max-posts')
      i++
    } else if (a === '--feed-days') {
      out.feedDays = value(i, 'feed-days')
      i++
    } else if (a.startsWith('--')) {
      throw new Error(`Unknown option ${a}`)
    } else {
      throw new Error(`Unexpected argument: ${a}`)
    }
  }
  return out
}

function validateSeed(value: unknown, label: string): string {
  if (typeof value !== 'string' || !/^[0-9a-fA-F]{64}$/.test(value.trim())) {
    throw new Error(`${label} must be a 64-hex Ed25519 seed`)
  }
  return value.trim().toLowerCase()
}

function validateSources(list: unknown): string[] {
  if (!Array.isArray(list)) throw new Error('sources must be an array of 64-hex public keys')
  const out: string[] = []
  for (const item of list) {
    if (typeof item !== 'string' || !/^[0-9a-f]{64}$/.test(item)) {
      throw new Error(`Invalid source public key: expected 64 lowercase hex`)
    }
    if (!out.includes(item)) out.push(item)
  }
  return out
}

function validateTags(value: unknown): string[] {
  if (!Array.isArray(value)) throw new Error('tags must be an array of valid tags')
  const out: string[] = []
  for (const tag of value) {
    if (typeof tag !== 'string' || !isTag(tag)) throw new Error('Invalid tag in config')
    if (!out.includes(tag)) out.push(tag)
  }
  return out
}

function parseNonNegativeNumber(value: string, label: string): number {
  const n = Number(value)
  if (value.trim() === '' || !Number.isFinite(n) || n < 0) throw new Error(`${label} must be a non-negative number`)
  return n
}

function parsePositiveInt(value: string, label: string): number {
  const n = Number(value)
  if (value.trim() === '' || !Number.isInteger(n) || n < 1) throw new Error(`${label} must be a positive integer`)
  return n
}

async function loadConfig(path: string): Promise<LoadedConfig> {
  let raw: unknown
  try {
    raw = JSON.parse(await readFile(path, 'utf8'))
  } catch (e) {
    throw new Error(`Cannot read config ${path}: ${errorMessage(e)}`)
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Config must be a JSON object')
  const obj = raw as Obj
  const cfg: LoadedConfig = {}
  if (obj.sources !== undefined) cfg.sources = validateSources(obj.sources)
  if (obj.tags !== undefined) cfg.tags = validateTags(obj.tags)
  if (obj.intervalSeconds !== undefined) {
    if (typeof obj.intervalSeconds !== 'number' || !Number.isFinite(obj.intervalSeconds) || obj.intervalSeconds < 0) {
      throw new Error('intervalSeconds must be a non-negative number')
    }
    cfg.intervalSeconds = obj.intervalSeconds
  }
  if (obj.maxPosts !== undefined) {
    if (typeof obj.maxPosts !== 'number' || !Number.isInteger(obj.maxPosts) || obj.maxPosts < 1) {
      throw new Error('maxPosts must be a positive integer')
    }
    cfg.maxPosts = obj.maxPosts
  }
  if (obj.feedDays !== undefined) {
    if (typeof obj.feedDays !== 'number' || !Number.isInteger(obj.feedDays) || obj.feedDays < 0) {
      throw new Error('feedDays must be a non-negative integer')
    }
    cfg.feedDays = obj.feedDays
  }
  if (obj.computeTallies !== undefined) {
    if (typeof obj.computeTallies !== 'boolean') throw new Error('computeTallies must be a boolean')
    cfg.computeTallies = obj.computeTallies
  }
  if (obj.publisherKey !== undefined) cfg.publisherKey = obj.publisherKey
  return cfg
}

function parseKeyMaterial(text: string): string {
  const trimmed = text.trim()
  if (!trimmed) throw new Error('Key file is empty')
  if (trimmed.startsWith('{')) {
    let parsed: unknown
    try {
      parsed = JSON.parse(trimmed)
    } catch {
      throw new Error('Key file is not valid JSON')
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Key file must contain {"seed":"<64 hex>"}')
    }
    return validateSeed((parsed as Obj).seed, 'Key file seed')
  }
  return validateSeed(trimmed, 'Key file seed')
}

async function loadPublisherKey(
  args: CliArgs,
  cfg: LoadedConfig,
): Promise<{ key: KeyPair; generatedPath?: string }> {
  if (args.keyFile) {
    const path = args.keyFile
    let content: string | null = null
    try {
      content = await readFile(path, 'utf8')
    } catch (e) {
      if ((e as { code?: string }).code !== 'ENOENT') {
        throw new Error(`Cannot read key file ${path}: ${errorMessage(e)}`)
      }
    }
    if (content === null) {
      const kp = generateKeyPair()
      const dir = dirname(path)
      if (dir && dir !== '.') await mkdir(dir, { recursive: true, mode: 0o700 })
      try {
        await writeFile(path, JSON.stringify({ seed: bytesToHex(kp.secretKey) }) + '\n', {
          mode: 0o600,
          flag: 'wx',
        })
        return { key: kp, generatedPath: path }
      } catch (e) {
        if ((e as { code?: string }).code !== 'EEXIST') throw e
        content = await readFile(path, 'utf8')
      }
    }
    return { key: keyPairFromSeed(hexToBytes(parseKeyMaterial(content))) }
  }
  if (cfg.publisherKey !== undefined) {
    const seed = validateSeed(cfg.publisherKey, 'publisherKey')
    return { key: keyPairFromSeed(hexToBytes(seed)) }
  }
  throw new Error('Missing publisher key: pass --key-file or set publisherKey in --config')
}

export async function main(argv: string[] = process.argv.slice(2)): Promise<number> {
  let args: CliArgs
  let cfg: LoadedConfig
  let peerPort: number
  let sources: string[]
  let tags: string[]
  let intervalSeconds: number
  let maxPosts: number
  let feedDays: number
  let computeTallies: boolean
  try {
    args = parseCliArgs(argv)
    if (args.help) {
      console.log(usage())
      return 0
    }
    cfg = args.config ? await loadConfig(args.config) : {}
    sources = args.sources.length ? validateSources(args.sources) : (cfg.sources ?? [])
    if (args.feedDays !== undefined) {
      const n = parseNonNegativeNumber(args.feedDays, 'feed-days')
      if (!Number.isInteger(n)) throw new Error('feed-days must be a non-negative integer')
      feedDays = n
    } else {
      feedDays = cfg.feedDays ?? 2
    }
    if (!sources.length && feedDays < 1) throw new Error('No feed days or sources configured')
    tags = cfg.tags ?? []
    const portText = args.peerPort ?? process.env.FREENET_PORT ?? '7509'
    peerPort = Number(portText)
    if (!Number.isInteger(peerPort) || peerPort < 1 || peerPort > 65535) {
      throw new Error('peer-port must be an integer between 1 and 65535')
    }
    intervalSeconds = args.interval !== undefined
      ? parseNonNegativeNumber(args.interval, 'interval')
      : (cfg.intervalSeconds ?? 0)
    maxPosts = args.maxPosts !== undefined
      ? parsePositiveInt(args.maxPosts, 'max-posts')
      : (cfg.maxPosts ?? DEFAULT_MAX_ENTRIES)
    computeTallies = args.noTallies ? false : (cfg.computeTallies ?? true)
  } catch (e) {
    console.error(`freeimg-indexer: ${errorMessage(e)}`)
    return 1
  }

  let publisherKey: KeyPair
  try {
    const loaded = await loadPublisherKey(args, cfg)
    publisherKey = loaded.key
    if (loaded.generatedPath) {
      console.error(`Generated publisher key ${publisherKey.publicKeyHex} (${loaded.generatedPath})`)
    }
  } catch (e) {
    console.error(`freeimg-indexer: ${errorMessage(e)}`)
    return 1
  }

  let client: IndexerClient
  try {
    client = await indexerClient({ peerPort })
  } catch (e) {
    console.error(`freeimg-indexer: ${errorMessage(e)}`)
    return 1
  }

  let stopping = false
  let wake: (() => void) | null = null
  const onSignal = () => {
    stopping = true
    const fn = wake
    wake = null
    fn?.()
  }
  process.once('SIGTERM', onSignal)
  process.once('SIGINT', onSignal)

  try {
    do {
      const summary = await runIndexerOnce({
        social: client.social,
        publisherKey,
        sources,
        feedDays,
        tags,
        maxPosts,
        computeTallies,
      })
      console.log(JSON.stringify(summary))
      if (!intervalSeconds || stopping) break
      await new Promise<void>((resolveSleep) => {
        const timer = setTimeout(() => {
          wake = null
          resolveSleep()
        }, intervalSeconds * 1000)
        wake = () => {
          clearTimeout(timer)
          resolveSleep()
        }
      })
    } while (!stopping)
    return 0
  } catch (e) {
    console.error(`freeimg-indexer: ${errorMessage(e)}`)
    return 1
  } finally {
    process.off('SIGTERM', onSignal)
    process.off('SIGINT', onSignal)
    client.close()
  }
}

function isMainModule(): boolean {
  if (!process.argv[1]) return false
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return false
  }
}

if (isMainModule()) {
  main()
    .then((code) => {
      if (code) process.exitCode = code
    })
    .catch((e) => {
      console.error(`freeimg-indexer: ${errorMessage(e)}`)
      process.exitCode = 1
    })
}
