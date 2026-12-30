// Pure projections over verified contract records: vote tallies, trending,
// handle resolution, discovery entries and moderation filters.
import { canonicalJson } from './canonical.ts'

type Obj = Record<string, unknown>

export interface VoteTally {
  up: number
  down: number
  net: number
  voters: number
}

/** Collapse vote records (possibly from several buckets) by voter LWW. */
export function tallyVotes(records: Obj[]): VoteTally {
  const latest = new Map<string, Obj>()
  for (const r of records) {
    const voter = r.voterId as string
    const prev = latest.get(voter)
    if (!prev || (r.revision as number) > (prev.revision as number)) latest.set(voter, r)
    else if ((r.revision as number) === (prev.revision as number)) {
      // deterministic tie break by canonical-ish JSON
      if (JSON.stringify(r) > JSON.stringify(prev)) latest.set(voter, r)
    }
  }
  let up = 0
  let down = 0
  for (const r of latest.values()) {
    if (r.value === 1) up++
    else if (r.value === -1) down++
  }
  return { up, down, net: up - down, voters: latest.size }
}

export interface ViewTally {
  count: number
  viewers: number
}

/** Collapse view receipts (possibly across pages/shards) by viewId LWW. */
export function summarizeViews(records: Obj[]): ViewTally {
  const latest = new Map<string, Obj>()
  for (const r of records) {
    if (typeof r.viewId !== 'string') continue
    const prev = latest.get(r.viewId)
    if (!prev || (r.revision as number) > (prev.revision as number)) latest.set(r.viewId, r)
    else if ((r.revision as number) === (prev.revision as number)) {
      if (JSON.stringify(r) > JSON.stringify(prev)) latest.set(r.viewId, r)
    }
  }
  const viewers = new Set<string>()
  for (const r of latest.values()) if (typeof r.viewerId === 'string') viewers.add(r.viewerId)
  return { count: latest.size, viewers: viewers.size }
}

/** All vote bucket shards, 00..ff. */
export function voteShards(): string[] {
  const out: string[] = []
  for (let i = 0; i < 256; i++) out.push(i.toString(16).padStart(2, '0'))
  return out
}

/** Trending score from the protocol design (age in hours). */
export function trendingScore(up: number, down: number, comments: number, ageHours: number): number {
  const age = Math.max(0, ageHours)
  return (up - down + 0.5 * comments) / Math.pow(age + 2, 1.3)
}

/** Fixed-point milli-score stored in DiscoveryEntry.scoreEstimate. */
export function trendingScoreMilli(up: number, down: number, comments: number, ageHours: number): number {
  return Math.max(0, Math.round(trendingScore(up, down, comments, ageHours) * 1000))
}

export function handleSuffix(owner: string): string {
  return owner.slice(0, 4)
}

export function handleKey(handle: string, owner: string): string {
  return `${handle}~${handleSuffix(owner)}`
}

/**
 * Resolve a handle claim. Query may be "name" or "name~suffix"; claims are
 * records from a handle registry contract. Highest revision wins, ties broken
 * by owner key for determinism.
 */
export function resolveHandleClaim(records: Obj[], query?: string): Obj | null {
  let name = query
  let suffix: string | undefined
  if (query && query.includes('~')) {
    const idx = query.lastIndexOf('~')
    name = query.slice(0, idx)
    suffix = query.slice(idx + 1)
  }
  const candidates = records.filter((r) => {
    if (name && r.handle !== name) return false
    if (suffix && !(r.owner as string).startsWith(suffix)) return false
    return true
  })
  if (!candidates.length) return null
  candidates.sort((a, b) => {
    const rev = (b.revision as number) - (a.revision as number)
    if (rev) return rev
    const ao = a.owner as string
    const bo = b.owner as string
    return ao < bo ? -1 : ao > bo ? 1 : 0
  })
  return candidates[0]
}

export interface DiscoverySourcePost {
  postId: string
  authorId: string
  title: string
  tags: string[]
  createdAt: number
  revision: number
  items?: { reference?: Obj; kind?: string }[]
}

export function discoveryEntryFromPost(
  post: DiscoverySourcePost,
  scoreEstimate = 0,
  thumbnail?: Obj,
): Obj {
  const entry: Obj = {
    postId: post.postId,
    authorId: post.authorId,
    title: post.title,
    tags: [...post.tags].sort(),
    createdAt: post.createdAt,
    postRevision: post.revision,
    scoreEstimate,
  }
  const thumb = thumbnail ?? post.items?.[0]?.reference
  if (thumb !== undefined) entry.thumbnail = thumb
  return entry
}

/** Collapse public-feed records across epochs/shards by authorId/postId LWW and drop tombstones. */
export function mergePublicFeedRecords(records: Obj[]): Obj[] {
  const latest = new Map<string, Obj>()
  for (const r of records) {
    if (typeof r.authorId !== 'string' || typeof r.postId !== 'string') continue
    const key = `${r.authorId}/${r.postId}`
    const prev = latest.get(key)
    if (!prev) {
      latest.set(key, r)
      continue
    }
    const rev = Number(r.revision) || 0
    const prevRev = Number(prev.revision) || 0
    if (rev > prevRev || (rev === prevRev && canonicalJson(r) > canonicalJson(prev))) latest.set(key, r)
  }
  return [...latest.values()].filter((r) => r.deleted !== true)
}

export interface ModerationSummary {
  labels: Record<string, string[]>
  reports: Obj[]
  filters: Obj[]
}

export function summarizeModeration(records: Obj[]): ModerationSummary {
  const labels: Record<string, string[]> = {}
  const reports: Obj[] = []
  const filters: Obj[] = []
  for (const r of records) {
    if (r.kind === 'label') {
      const target = r.targetId as string
      const list = labels[target] ?? []
      const label = r.label as string
      if (!list.includes(label)) list.push(label)
      labels[target] = list
    } else if (r.kind === 'report') {
      reports.push(r)
    } else if (r.kind === 'filter') {
      filters.push(r)
    }
  }
  return { labels, reports, filters }
}

export function isTargetHidden(summary: ModerationSummary, targetId: string): boolean {
  const labels = summary.labels[targetId] ?? []
  if (labels.includes('hide') || labels.includes('spam') || labels.includes('nsfw')) return true
  return summary.filters.some((f) => f.targetId === targetId && f.action === 'hide')
}

export function sortJournalEntries(entries: Obj[]): Obj[] {
  return [...entries].sort((a, b) => {
    const t = (b.timestamp as number) - (a.timestamp as number)
    if (t) return t
    return (b.sequence as number) - (a.sequence as number)
  })
}

/** Net score from a vote tally, used for comment ordering. */
export function commentScore(tally: VoteTally): number {
  return tally.net
}

/** Wilson lower bound (95%) for "best" comment ordering. */
export function bestCommentScore(tally: VoteTally): number {
  const n = tally.up + tally.down
  if (n === 0) return 0
  const p = tally.up / n
  const z = 1.96
  const z2 = z * z
  return (p + z2 / (2 * n) - z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n)) / (1 + z2 / n)
}

export function sortComments(
  records: Obj[],
  order: 'new' | 'old' | 'top' | 'best' = 'new',
  scoreFor?: (record: Obj) => number,
): Obj[] {
  return [...records].sort((a, b) => {
    if (order === 'top' || order === 'best') {
      const sa = scoreFor ? scoreFor(a) : 0
      const sb = scoreFor ? scoreFor(b) : 0
      if (sa !== sb) return sb - sa
    }
    const ca = (a.createdAt as number) || 0
    const cb = (b.createdAt as number) || 0
    return order === 'old' ? ca - cb : cb - ca
  })
}

/** Extract @handle style mentions from comment/bio text. */
export function extractMentions(text: string): string[] {
  const out = new Set<string>()
  const re = /(?:^|[^A-Za-z0-9_])@([a-z0-9_]{3,32}(?:~[0-9a-f]{4})?)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) out.add(m[1])
  return [...out]
}

/** Follow a release registry migration chain from a starting version. */
export function resolveReleaseTarget(
  state: Obj,
  fromVersion: number,
): { version: number; wasmHash: string } | null {
  const current = state.currentVersion as number
  if (fromVersion === current) {
    return { version: current, wasmHash: state.wasmHash as string }
  }
  const migrations = (state.migrations as Obj[]) ?? []
  let version = fromVersion
  let wasmHash: string | null = null
  const seen = new Set<number>()
  while (version !== current) {
    if (seen.has(version)) return null
    seen.add(version)
    const step = migrations.find((m) => m.from === version)
    if (!step) break
    version = step.to as number
    wasmHash = step.wasmHash as string
  }
  if (version === current) return { version: current, wasmHash: (state.wasmHash as string) ?? wasmHash }
  return wasmHash ? { version, wasmHash } : null
}
