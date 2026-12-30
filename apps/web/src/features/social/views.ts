// Anonymous view receipts: recorded on post-detail open, deduped locally for
// VIEW_DEDUPE_MS, queued pre-signed in Web Storage (memory fallback in the
// opaque website iframe) and written in the background without blocking UI.
import {
  CAPS,
  DEFAULT_VIEW_DEDUPE_MS,
  ProtocolError,
  b64uDecode,
  b64uEncode,
  buildViewRecord,
  generateKeyPair,
  paramsFor,
  parseAndValidateState,
  parseParams,
  randomId,
  summarizeViews,
  viewPageParams,
  viewShard,
  viewShards,
} from '@freeimg/protocol'
import { backgroundSocialClient, mapFeedReads } from './transport.ts'

export const VIEW_DEDUPE_MS = DEFAULT_VIEW_DEDUPE_MS

const VIEWED_KEY = 'freeimg.viewed.v1'
const PENDING_VIEWS_KEY = 'freeimg.pending.views.v1'
const MAX_VIEW_SEGMENTS = 8
const MAX_PENDING_VIEWS = 32
const VIEWED_KEEP_MS = 7 * 24 * 60 * 60 * 1000
const VIEW_PAGE_FULL_BYTES = CAPS.view - 32 * 1024
const VIEW_SHARD_TIMEOUT_MS = 800
const VIEW_SHARD_BUDGET_MS = 1500

export interface PendingView {
  target: string
  params: string
  record: Record<string, unknown>
}

let memoryViewed: Record<string, number> = {}
let memoryPending: PendingView[] = []

function readViewed(): Record<string, number> {
  try {
    const raw = JSON.parse(localStorage.getItem(VIEWED_KEY) || '{}')
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      const stored: Record<string, number> = {}
      for (const [key, value] of Object.entries(raw)) {
        if (typeof value === 'number' && Number.isFinite(value)) stored[key] = value
      }
      memoryViewed = { ...memoryViewed, ...stored }
    }
  } catch {}
  return { ...memoryViewed }
}

function writeViewed(viewed: Record<string, number>) {
  memoryViewed = viewed
  try {
    localStorage.setItem(VIEWED_KEY, JSON.stringify(viewed))
  } catch {}
}

function isPendingView(value: unknown): value is PendingView {
  if (!value || typeof value !== 'object') return false
  const v = value as Partial<PendingView>
  return (
    typeof v.target === 'string' &&
    typeof v.params === 'string' &&
    Boolean(v.record) &&
    typeof v.record === 'object' &&
    !Array.isArray(v.record)
  )
}

function readPending(): PendingView[] {
  try {
    const raw = JSON.parse(localStorage.getItem(PENDING_VIEWS_KEY) || '[]')
    if (Array.isArray(raw)) {
      memoryPending = raw.filter(isPendingView)
      return [...memoryPending]
    }
  } catch {}
  return [...memoryPending]
}

function writePending(pending: PendingView[]) {
  memoryPending = pending
  try {
    localStorage.setItem(PENDING_VIEWS_KEY, JSON.stringify(pending))
  } catch {}
}

function pendingKey(entry: PendingView): string {
  const viewId = entry.record.viewId
  return typeof viewId === 'string' && viewId
    ? 'id:' + viewId
    : 'p:' + entry.target + ':' + entry.params
}

function replacePending(entry: PendingView) {
  const key = pendingKey(entry)
  const pending = readPending()
  let found = false
  const next = pending.map((item) => {
    if (pendingKey(item) !== key) return item
    found = true
    return entry
  })
  writePending(found ? next : [...next, entry].slice(-MAX_PENDING_VIEWS))
}

function removePending(key: string) {
  const pending = readPending()
  const next = pending.filter((item) => pendingKey(item) !== key)
  if (next.length !== pending.length) writePending(next)
}

export function shouldRecordView(
  target: string,
  now = Date.now(),
  dedupeMs = VIEW_DEDUPE_MS,
): boolean {
  const last = readViewed()[target]
  if (typeof last !== 'number') return true
  const elapsed = now - last
  return elapsed < 0 || elapsed >= dedupeMs
}

function resignPendingView(entry: PendingView, segment: number): PendingView | null {
  const r = entry.record
  const viewId = typeof r.viewId === 'string' ? r.viewId : ''
  const postId = typeof r.postId === 'string' ? r.postId : entry.target
  const viewedAt = typeof r.viewedAt === 'number' ? r.viewedAt : Date.now()
  const revision = typeof r.revision === 'number' ? r.revision : 1
  const epoch = typeof r.epoch === 'string' || typeof r.epoch === 'number' ? r.epoch : 0
  const shard = typeof r.shard === 'string' && r.shard ? r.shard : viewShard(viewId)
  if (!viewId || !postId) return null
  try {
    const params = paramsFor.view(postId, epoch, shard, String(segment).padStart(5, '0'))
    const record = buildViewRecord(
      params,
      { viewId, postId, viewedAt, revision },
      generateKeyPair(),
    )
    return { target: entry.target, params: b64uEncode(params), record }
  } catch {
    return null
  }
}

async function publishPendingView(
  initial: PendingView,
): Promise<'ok' | 'invalid' | 'retry'> {
  let entry = initial
  const client = backgroundSocialClient()
  for (;;) {
    let params: Uint8Array
    try {
      params = b64uDecode(entry.params)
    } catch {
      return 'invalid'
    }
    try {
      await client.putRecord(params, entry.record)
      return 'ok'
    } catch (e) {
      const code = e instanceof ProtocolError ? e.code : ''
      if (code === 'INVALID') return 'invalid'
      if (code === 'TOO_LARGE') {
        const segment = Number(entry.record.segment)
        if (!Number.isInteger(segment) || segment >= MAX_VIEW_SEGMENTS) return 'invalid'
        const next = resignPendingView(entry, segment + 1)
        if (!next) return 'invalid'
        entry = next
        replacePending(entry)
        continue
      }
      return 'retry'
    }
  }
}

let flushPromise: Promise<void> | null = null

export function flushPendingViews(): Promise<void> {
  if (!flushPromise) {
    flushPromise = runFlush().finally(() => {
      flushPromise = null
    })
  }
  return flushPromise
}

async function runFlush() {
  const attempted = new Set<string>()
  for (;;) {
    const pending = readPending().filter((entry) => !attempted.has(pendingKey(entry)))
    if (!pending.length) return
    for (const entry of pending) {
      const key = pendingKey(entry)
      attempted.add(key)
      const current = readPending().find((item) => pendingKey(item) === key)
      if (!current) continue
      const result = await publishPendingView(current)
      if (result === 'ok' || result === 'invalid') removePending(key)
    }
  }
}

/** Marks the dedupe window, queues a pre-signed receipt and flushes in the background. */
export function recordPostView(target: string, dedupeMs = VIEW_DEDUPE_MS): boolean {
  const now = Date.now()
  if (!shouldRecordView(target, now, dedupeMs)) return false
  const viewed = readViewed()
  viewed[target] = now
  for (const [key, at] of Object.entries(viewed)) {
    if (!(now - at <= VIEWED_KEEP_MS)) delete viewed[key]
  }
  writeViewed(viewed)
  try {
    const viewId = randomId()
    const params = paramsFor.view(target, 0, viewShard(viewId), '00001')
    const record = buildViewRecord(
      params,
      { viewId, postId: target, viewedAt: now, revision: 1 },
      generateKeyPair(),
    )
    const entry: PendingView = { target, params: b64uEncode(params), record }
    const pending = readPending().filter((item) => pendingKey(item) !== pendingKey(entry))
    writePending([...pending, entry].slice(-MAX_PENDING_VIEWS))
  } catch {
    return false
  }
  void flushPendingViews()
  return true
}

/** Reads view pages over pooled short-lived sockets so post loading never stalls. */
export async function fetchViewCount(target: string): Promise<number | null> {
  const records: Record<string, unknown>[] = []
  let tasks = viewShards().map((shard) => ({ shard, segment: 1 }))
  let succeeded = 0
  for (let round = 0; round < MAX_VIEW_SEGMENTS && tasks.length; round++) {
    const next: { shard: string; segment: number }[] = []
    const pages = await mapFeedReads(
      tasks,
      async (social, { shard, segment }) => {
        const params = viewPageParams(target, {
          epoch: 0,
          shard,
          segment: String(segment).padStart(5, '0'),
        })
        const bytes = await social.readBytes(params)
        if (!bytes) return { records: [] as Record<string, unknown>[], full: false }
        const state = parseAndValidateState(parseParams(params), bytes)
        return {
          records: state.records as Record<string, unknown>[],
          full: bytes.length >= VIEW_PAGE_FULL_BYTES,
        }
      },
      () => null,
      {
        timeoutMs: VIEW_SHARD_TIMEOUT_MS,
        budgetMs: VIEW_SHARD_BUDGET_MS,
        concurrency: 16,
      },
    )
    pages.forEach((page, i) => {
      if (!page) return
      succeeded++
      records.push(...page.records)
      if (page.full) next.push({ shard: tasks[i].shard, segment: tasks[i].segment + 1 })
    })
    tasks = next
  }
  if (!succeeded) return null
  const { count } = summarizeViews(records)
  return typeof count === 'number' ? count : null
}

export function formatViewCount(count: number): string {
  if (count < 1000) return String(Math.max(0, Math.round(count)))
  const k = Math.round(count / 100) / 10
  if (k < 1000) return `${k >= 100 ? Math.round(k) : k}K`
  const m = Math.round(count / 10000) / 100
  return `${m >= 100 ? Math.round(m) : m}M`
}
