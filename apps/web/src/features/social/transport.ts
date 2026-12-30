// Browser social transport: direct websocket in the Freenet website container,
// loopback HTTP bridge while developing on 127.0.0.1.
import {
  FimgurSocial,
  FreenetSocialTransport,
  ProtocolError,
  SOCIAL_WASM_CODE_HASH,
  b64uDecode,
  b64uEncode,
  openFreenetWs,
  type SocialTransport,
} from '@fimgur/protocol'
import wasm from '@fimgur/contract-artifacts/fimgur-social-object.wasm'
import wasmView from '@fimgur/contract-artifacts/fimgur-view-object.wasm'

function token(): string {
  return document.querySelector<HTMLMetaElement>('meta[name="fimgur-token"]')?.content || ''
}

export class LoopbackSocialTransport implements SocialTransport {
  async post(path: string, body: unknown) {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-fimgur': token() },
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
  if (__FIMGUR_WEBSITE__) {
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

let client: FimgurSocial | null = null

export function socialClient(): FimgurSocial {
  if (!client) client = new FimgurSocial(createSocialTransport())
  return client
}

// Interactive writes get their own connection so slow feed/post reads queued on
// the read socket never delay a send.
let writeClient: FimgurSocial | null = null

export function writeSocialClient(): FimgurSocial {
  if (!writeClient) writeClient = new FimgurSocial(createSocialTransport())
  return writeClient
}

const FEED_CONCURRENCY = 8
const FEED_TIMEOUT_MS = 600
const FEED_BUDGET_MS = 800

export type FeedReadOptions = {
  timeoutMs?: number
  budgetMs?: number
  concurrency?: number
}

// Each websocket serializes its requests, and a missing-contract lookup can
// take 5-30s. Feed reads fan out over several short-lived connections and are
// capped to a sub-second budget so Explore only shows what the node already
// has cached instead of waiting on empty shards.
export async function mapFeedReads<T, R>(
  items: T[],
  fn: (social: FimgurSocial, item: T) => Promise<R>,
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
      const social = new FimgurSocial(transport)
      try {
        for (;;) {
          const index = next++
          if (index >= items.length) break
          const remaining = deadline - Date.now()
          if (remaining <= 0) {
            results[index] = fallback(items[index])
            continue
          }
          if (transport.timeoutMs !== undefined)
            transport.timeoutMs = Math.min(timeoutMs, remaining)
          try {
            results[index] = await fn(social, items[index])
          } catch {
            results[index] = fallback(items[index])
          }
        }
      } finally {
        transport.reset?.()
      }
    }),
  )
  return results
}

// Best-effort journal/notification writes get their own connection so slow
// background contracts never block interactive reads or comment writes.
let backgroundClient: FimgurSocial | null = null

export function backgroundSocialClient(): FimgurSocial {
  if (!backgroundClient) backgroundClient = new FimgurSocial(createSocialTransport())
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
