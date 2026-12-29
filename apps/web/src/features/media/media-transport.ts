import {
  FreenetMediaTransport,
  openFreenetWs,
  WASM_CODE_HASH,
  MediaError,
  b64uDecode,
  b64uEncode,
} from '@fimgur/media'
import wasm from '@fimgur/contract-artifacts/fimgur-media-object.wasm'

const wireRef = (ref: any) => ({
  code: b64uEncode(ref.code),
  key: b64uEncode(ref.key),
  kind: ref.kind,
  len: ref.len,
  hash: b64uEncode(ref.hash),
})

function token(): string {
  return document.querySelector<HTMLMetaElement>('meta[name="fimgur-token"]')?.content || ''
}

/** Loopback HTTP bridge for local development; only same-origin with token. */
class LoopbackTransport {
  async capabilities() {
    return { maxObjectBytes: 1_048_576, correlatedRequests: true, fifo: false }
  }
  async post(path: string, body: any) {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-fimgur': token() },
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

export function createMediaTransport() {
  if (__FIMGUR_WEBSITE__) {
    const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/v1/contract/command'
    return new FreenetMediaTransport({
      client: null,
      wasm,
      wasmHash: WASM_CODE_HASH,
      connect: () => openFreenetWs(url),
      timeoutMs: 30_000,
    } as any)
  }
  return new LoopbackTransport()
}
