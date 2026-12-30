import {
  FreenetMediaTransport,
  openFreenetWs,
  WASM_CODE_HASH,
  MediaError,
  b64uDecode,
  b64uEncode,
} from '@freeimg/media'
import wasm from '@freeimg/contract-artifacts/freeimg-media-object.wasm'

const wireRef = (ref: any) => ({
  code: b64uEncode(ref.code),
  key: b64uEncode(ref.key),
  kind: ref.kind,
  len: ref.len,
  hash: b64uEncode(ref.hash),
})

function token(): string {
  return document.querySelector<HTMLMetaElement>('meta[name="freeimg-token"]')?.content || ''
}

/** Loopback HTTP bridge for local development; only same-origin with token. */
class LoopbackTransport {
  async capabilities() {
    return { maxObjectBytes: 1_048_576, correlatedRequests: true, fifo: false }
  }
  async post(path: string, body: any) {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-freeimg': token() },
      body: JSON.stringify(body),
    })
    let out: any = null
    try {
      out = await res.json()
    } catch {}
    if (!res.ok || out?.error) throw new MediaError(out?.code || 'OFFLINE', out?.error || 'Media request failed')
    return out
  }
  async putImmutable(ref: any, params: Uint8Array, state: Uint8Array) {
    const out = await this.post('/media/put', {
      ref: wireRef(ref),
      params: b64uEncode(params),
      state: b64uEncode(state),
    })
    return { key: out.key, idempotent: !!out.idempotent, scope: 'network' }
  }
  async get(ref: any) {
    const out = await this.post('/media/get', { ref: wireRef(ref) })
    return { state: b64uDecode(out.state), params: b64uDecode(out.params), ref }
  }
}

// Each connection is FIFO and serialized; a small pool lets upload sync
// multiple immutable objects without changing per-connection ordering.
class PooledMediaTransport {
  private transports: any[]
  private busy: number[]
  private next = 0
  constructor(transports: any[]) {
    this.transports = transports
    this.busy = transports.map(() => 0)
  }
  private async run<T>(fn: (transport: any) => Promise<T>): Promise<T> {
    const n = this.transports.length
    if (n === 1) return fn(this.transports[0])
    let pick = 0
    for (let i = 0; i < n; i++) {
      const idx = (this.next + i) % n
      if (this.busy[idx] < this.busy[pick]) pick = idx
    }
    this.next = (pick + 1) % n
    this.busy[pick]++
    try {
      return await fn(this.transports[pick])
    } finally {
      this.busy[pick]--
    }
  }
  putImmutable(ref: any, params: Uint8Array, state: Uint8Array, signal?: AbortSignal, options?: any) {
    return this.run((t) => t.putImmutable(ref, params, state, signal, options))
  }
  get(ref: any, signal?: AbortSignal) {
    return this.run((t) => t.get(ref, signal))
  }
  capabilities() {
    return this.transports[0].capabilities()
  }
}

export function createMediaTransport({ connections = 1 }: { connections?: number } = {}) {
  const count = Math.max(1, Math.floor(connections))
  if (__FREEIMG_WEBSITE__) {
    const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/v1/contract/command'
    const transports = Array.from({ length: count }, () => new FreenetMediaTransport({
      client: null,
      wasm,
      wasmHash: WASM_CODE_HASH,
      connect: () => openFreenetWs(url),
      timeoutMs: 30_000,
    } as any))
    return count > 1 ? new PooledMediaTransport(transports) : transports[0]
  }
  return new LoopbackTransport()
}
