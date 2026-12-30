// Browser social transport: direct websocket in the Freenet website container,
// loopback HTTP bridge while developing on 127.0.0.1.
import {
  FreeimgSocial,
  FreenetSocialTransport,
  ProtocolError,
  SOCIAL_WASM_CODE_HASH,
  b64uDecode,
  b64uEncode,
  openFreenetWs,
  type SocialTransport,
} from '@freeimg/protocol'
import wasm from '@freeimg/contract-artifacts/freeimg-social-object.wasm'
import wasmView from '@freeimg/contract-artifacts/freeimg-view-object.wasm'

function token(): string {
  return document.querySelector<HTMLMetaElement>('meta[name="freeimg-token"]')?.content || ''
}

export class LoopbackSocialTransport implements SocialTransport {
  async post(path: string, body: unknown) {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-freeimg': token() },
      body: JSON.stringify(body),
    })
    let out: any = null
    try {
      out = await res.json()
    } catch {}
    if (!res.ok || out?.error)
      throw new ProtocolError(out?.code || 'OFFLINE', out?.error || 'Social request failed')
    return out
  }
  async put(params: Uint8Array, state: Uint8Array) {
    const out = await this.post('/social/put', { params: b64uEncode(params), state: b64uEncode(state) })
    return { key: out.key, idempotent: !!out.idempotent }
  }
  async update(params: Uint8Array, state: Uint8Array) {
    const out = await this.post('/social/update', { params: b64uEncode(params), state: b64uEncode(state) })
    return { key: out.key }
  }
  async get(params: Uint8Array): Promise<Uint8Array | null> {
    const out = await this.post('/social/get', { params: b64uEncode(params) })
    return out?.state ? b64uDecode(out.state) : null
  }
}

export function createSocialTransport(timeoutMs = 90_000): SocialTransport {
  if (__FREEIMG_WEBSITE__) {
    const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/v1/contract/command'
    return new FreenetSocialTransport({
      wasm,
      wasmHash: SOCIAL_WASM_CODE_HASH,
      viewWasm: wasmView,
      connect: () => openFreenetWs(url, { timeoutMs: 9000 }),
      timeoutMs,
    })
  }
  return new LoopbackSocialTransport()
}

let client: FreeimgSocial | null = null

export function socialClient(): FreeimgSocial {
  if (!client) client = new FreeimgSocial(createSocialTransport())
  return client
}

// Interactive writes get their own connection so slow feed/post reads queued on
// the read socket never delay a send.
let writeClient: FreeimgSocial | null = null

export function writeSocialClient(): FreeimgSocial {
  if (!writeClient) writeClient = new FreeimgSocial(createSocialTransport())
  return writeClient
}

const FEED_CONCURRENCY = 8
const FEED_TIMEOUT_MS = 600
const FEED_BUDGET_MS = 800

export type FeedReadOptions = {
  timeoutMs?: number
  budgetMs?: number
  concurrency?: number
  stats?: { failed: number }
}

// Each websocket serializes its requests, and a missing-contract lookup can
// take 5-30s. Feed reads fan out over several short-lived connections and are
// capped to a sub-second budget so Explore only shows what the node already
// has cached instead of waiting on empty shards.
export async function mapFeedReads<T, R>(
  items: T[],
  fn: (social: FreeimgSocial, item: T) => Promise<R>,
  fallback: (item: T) => R,
  options: FeedReadOptions = {},
): Promise<R[]> {
  if (!items.length) return []
  const timeoutMs = options.timeoutMs ?? FEED_TIMEOUT_MS
  const budgetMs = options.budgetMs ?? FEED_BUDGET_MS
  const results = new Array<R>(items.length)
  const deadline = Date.now() + budgetMs
  let next = 0
  const workers = Math.min(options.concurrency ?? FEED_CONCURRENCY, items.length)
  await Promise.all(
    Array.from({ length: workers }, async () => {
      const transport = createSocialTransport(timeoutMs) as SocialTransport & {
        reset?: () => void
        timeoutMs?: number
      }
      const social = new FreeimgSocial(transport)
      try {
        for (;;) {
          const index = next++
          if (index >= items.length) break
          const remaining = deadline - Date.now()
          if (remaining <= 0) {
            results[index] = fallback(items[index])
            if (options.stats) options.stats.failed++
            continue
          }
          if (transport.timeoutMs !== undefined)
            transport.timeoutMs = Math.min(timeoutMs, remaining)
          try {
            results[index] = await fn(social, items[index])
          } catch {
            results[index] = fallback(items[index])
            if (options.stats) options.stats.failed++
          }
        }
      } finally {
        transport.reset?.()
      }
    }),
  )
  return results
}

// One-off reads that must not sit behind missing-contract lookups on the
// shared social socket. Transport timeout bounds the request; closing the
// socket cancels anything still pending.
export async function withFreshSocial<T>(
  fn: (social: FreeimgSocial) => Promise<T>,
  timeoutMs = 1800,
): Promise<T> {
  const transport = createSocialTransport(timeoutMs) as SocialTransport & { reset?: () => void }
  try {
    return await fn(new FreeimgSocial(transport))
  } finally {
    transport.reset?.()
  }
}

// Identity reads get their own socket and one short retry: a node that has not
// propagated the contract yet answers NOT_FOUND quickly, and a transient node
// failure must not be cached as "identity not found".
export async function readIdentityFresh(id: string): Promise<Record<string, unknown> | null> {
  let lastError: unknown = null
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const state = await withFreshSocial((social) => social.readIdentity(id), 10_000)
      if (state) return state
      lastError = null
    } catch (e) {
      if (!(e instanceof ProtocolError) || !['TIMEOUT', 'OFFLINE'].includes(e.code)) throw e
      lastError = e
    }
    if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 500))
  }
  if (lastError) throw lastError
  return null
}

// Best-effort journal/notification writes get their own connection so slow
// background contracts never block interactive reads or comment writes.
let backgroundClient: FreeimgSocial | null = null

export function backgroundSocialClient(): FreeimgSocial {
  if (!backgroundClient) backgroundClient = new FreeimgSocial(createSocialTransport())
  return backgroundClient
}

const SOCIAL_HINTS: Record<string, string> = {
  OFFLINE: 'Start or reconnect your local Freenet node, then retry.',
  TIMEOUT: 'The Freenet node timed out; retry when it responds.',
  NOT_FOUND: 'This record does not exist on the network yet.',
  TOO_LARGE: 'The record is too large for this contract segment; choose the next segment.',
  INVALID: 'The record or link failed protocol validation.',
  UNSUPPORTED: 'This client does not support that protocol object.',
  CONFLICT: 'A concurrent write won; reload and retry.',
}

export function friendlySocialError(e: unknown): string {
  const code = e instanceof ProtocolError ? e.code : ''
  const message = e instanceof Error ? e.message : String(e)
  const hint = SOCIAL_HINTS[code]
  return hint ? `${message} ${hint}` : message
}

export function isTooLarge(e: unknown): boolean {
  return e instanceof ProtocolError && e.code === 'TOO_LARGE'
}
