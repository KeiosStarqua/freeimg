// @ts-nocheck
// MediaTransport adapter: immutable content contracts with verified reads.
import { blake3 } from '@noble/hashes/blake3.js'
import { MediaError } from './errors.ts'
import {
  WASM_CODE_HASH,
  WASM_CODE_HASH_HEX,
  bytesToHex,
  b64uEncode,
  deriveObjectKey,
  encodeParams,
  verifyObjectState,
  validateRefShape,
  MAX_STATE,
} from './protocol.ts'

const keyId = (ref) => b64uEncode(ref.key)

export class MemoryMediaTransport {
  constructor({ offline = false } = {}) {
    this.store = new Map()
    this.lost = new Set()
    this.corruptKeys = new Set()
    this.offline = offline
    this.stats = { puts: 0, gets: 0, bytesPut: 0, bytesGet: 0 }
  }
  async capabilities() {
    return { maxObjectBytes: MAX_STATE[1], correlatedRequests: true, fifo: false }
  }
  async deriveKey(codeId, params) {
    return deriveObjectKey(params, codeId)
  }
  async putImmutable(ref, params, state) {
    if (this.offline) throw new MediaError('OFFLINE', 'Transport offline')
    this.stats.puts++
    const bytes = state instanceof Uint8Array ? state : new Uint8Array(state)
    verifyObjectState(ref, bytes)
    if (!params || !(params instanceof Uint8Array)) throw new MediaError('INVALID', 'Missing params')
    const expectedParams = encodeParams(ref.kind, bytes)
    if (expectedParams.length !== params.length || expectedParams.some((b, i) => b !== params[i]))
      throw new MediaError('INVALID', 'Params do not match state')
    const id = keyId(ref)
    const existing = this.store.get(id)
    if (existing) {
      if (existing.state.length !== bytes.length || existing.state.some((b, i) => b !== bytes[i]))
        throw new MediaError('INVALID', 'Immutable object already has different state')
      this.lost.delete(id)
      this.corruptKeys.delete(id)
      return { key: id, idempotent: true, scope: 'local' }
    }
    this.store.set(id, { ref, params: Uint8Array.from(params), state: Uint8Array.from(bytes) })
    this.lost.delete(id)
    this.corruptKeys.delete(id)
    this.stats.bytesPut += bytes.length
    return { key: id, idempotent: false, scope: 'local' }
  }
  async get(ref) {
    if (this.offline) throw new MediaError('OFFLINE', 'Transport offline')
    this.stats.gets++
    const id = keyId(ref)
    if (this.lost.has(id)) throw new MediaError('NOT_FOUND', 'Object not found')
    const entry = this.store.get(id)
    if (!entry) throw new MediaError('NOT_FOUND', 'Object not found')
    if (this.corruptKeys.has(id)) {
      const bad = Uint8Array.from(entry.state)
      bad[bad.length - 1] ^= 0xff
      throw new MediaError('CORRUPT', 'Object failed verification')
    }
    verifyObjectState(ref, entry.state)
    this.stats.bytesGet += entry.state.length
    return { ref, state: Uint8Array.from(entry.state), params: Uint8Array.from(entry.params) }
  }
  // Test/fault-injection helpers.
  lose(ref) {
    const id = keyId(ref)
    this.lost.add(id)
  }
  corrupt(ref) {
    this.corruptKeys.add(keyId(ref))
  }
  setOffline(v) {
    this.offline = !!v
  }
  has(ref) {
    const id = keyId(ref)
    return this.store.has(id) && !this.lost.has(id)
  }
}

/**
 * Transport over the local Freenet node websocket API. All responses on one
 * connection are FIFO; requests are serialized through a mutex. On a timeout
 * or abort the connection is closed so a late response cannot be delivered to
 * a different request, and the next call reconnects.
 */
export class FreenetMediaTransport {
  constructor({ client, connect, wasm, wasmHash = WASM_CODE_HASH, timeoutMs = 30_000 }) {
    if (!wasm || !(wasm instanceof Uint8Array) && !Array.isArray(wasm)) throw new MediaError('INVALID', 'Media contract WASM missing')
    this.wasm = Uint8Array.from(wasm)
    if (typeof wasmHash === 'string') {
      const hex = wasmHash
      wasmHash = new Uint8Array(hex.match(/../g).map((b) => parseInt(b, 16)))
    }
    this.wasmHash = Uint8Array.from(wasmHash)
    if (bytesToHex(this.wasmHash) !== WASM_CODE_HASH_HEX)
      throw new MediaError('UNSUPPORTED', 'Unexpected media contract WASM hash')
    this.client = client
    this.connect = connect
    this.timeoutMs = timeoutMs
    this.queue = Promise.resolve()
    this.stats = { puts: 0, gets: 0, bytesPut: 0, bytesGet: 0 }
  }
  async rawClient() {
    if (this.client) {
      const ws = this.client.ws
      if (!ws || ws.readyState === undefined || ws.readyState === 1) return this.client
      this.resetClient()
    }
    if (!this.connect) throw new MediaError('OFFLINE', 'No Freenet connection')
    this.client = await this.connect()
    return this.client
  }
  resetClient() {
    const c = this.client
    this.client = null
    try {
      c?.ws?.close()
    } catch {}
  }
  serialize(fn, signal) {
    const run = async () => {
      if (signal?.aborted) throw new MediaError('CANCELLED', 'Request cancelled')
      const client = await this.rawClient()
      return new Promise((resolve, reject) => {
        let done = false
        const finish = (err, value) => {
          if (done) return
          done = true
          clearTimeout(timer)
          signal?.removeEventListener?.('abort', onAbort)
          if (err) {
            if (err instanceof MediaError) reject(err)
            else reject(this.classify(err))
          } else resolve(value)
        }
        const onAbort = () => {
          this.resetClient()
          finish(new MediaError('CANCELLED', 'Request cancelled'))
        }
        const timer = setTimeout(() => {
          this.resetClient()
          finish(new MediaError('TIMEOUT', 'Freenet request timed out'))
        }, this.timeoutMs)
        signal?.addEventListener?.('abort', onAbort, { once: true })
        Promise.resolve()
          .then(() => fn(client))
          .then((v) => finish(null, v), (e) => {
            if (/timeout|disconnect|closed/i.test(String(e?.message || e))) this.resetClient()
            finish(e)
          })
      })
    }
    const p = this.queue.then(run, run)
    this.queue = p.catch(() => {})
    return p
  }
  classify(e) {
    const msg = String(e?.message || e)
    if (/not found|missing contract/i.test(msg)) return new MediaError('NOT_FOUND', 'Object not found')
    if (/timeout/i.test(msg)) return new MediaError('TIMEOUT', 'Freenet request timed out')
    if (/disconnect|closed|connect/i.test(msg)) return new MediaError('OFFLINE', 'Freenet transport unavailable')
    if (/invalid|verification|hash/i.test(msg)) return new MediaError('CORRUPT', 'Object rejected by contract: ' + msg)
    return e instanceof MediaError ? e : new MediaError('INVALID', msg)
  }
  async capabilities() {
    return { maxObjectBytes: MAX_STATE[1], correlatedRequests: false, fifo: true }
  }
  async deriveKey(codeId, params) {
    return deriveObjectKey(params, codeId)
  }
  async putImmutable(ref, params, state, signal, { checkExisting = true } = {}) {
    const bytes = state instanceof Uint8Array ? state : new Uint8Array(state)
    verifyObjectState(ref, bytes)
    const expected = encodeParams(ref.kind, bytes)
    if (!params || expected.length !== params.length || expected.some((b, i) => b !== params[i]))
      throw new MediaError('INVALID', 'Params do not match state')
    // A fresh random object key cannot exist yet; skip the network GET (missing
    // contracts search until timeout). Retries re-check because a timed-out PUT
    // may already have landed, and a duplicate PUT can stall until timeout.
    if (checkExisting) {
      try {
        const existing = await this.get(ref, signal)
        if (existing.state.length === bytes.length && existing.state.every((b, i) => b === bytes[i]))
          return { key: b64uEncode(ref.key), idempotent: true, scope: 'network' }
      } catch (e) {
        const code = e instanceof MediaError ? e.code : ''
        if (code === 'TIMEOUT' || code === 'CANCELLED') throw e
        // NOT_FOUND / CORRUPT: proceed to put the exact valid state.
      }
    }
    const F = await import('@freenetorg/freenet-stdlib')
    const { ContractCodeT } = await import('@freenetorg/freenet-stdlib/common')
    const { RelatedContractsT } = await import('@freenetorg/freenet-stdlib/client-request')
    const key = new F.ContractKey(Array.from(ref.key), Array.from(this.wasmHash))
    const code = new ContractCodeT(Array.from(this.wasm), Array.from(this.wasmHash))
    const contract = new F.WasmContractV1(code, Array.from(params), key)
    const container = new F.ContractContainer(F.ContractType.WasmContractV1, contract)
    const out = await this.serialize(
      (client) => client.put(new F.PutRequest(container, Array.from(bytes), new RelatedContractsT([]), true)),
      signal,
    )
    this.stats.puts++
    this.stats.bytesPut += bytes.length
    let idempotent = false
    if (out && out.key) {
      const got = typeof out.key.bytes === 'function' ? out.key.bytes() : out.key.instance?.data
      if (!got || bytesToHex(got) !== bytesToHex(ref.key)) throw new MediaError('INVALID', 'Unexpected Freenet instance key')
    }
    return { key: b64uEncode(ref.key), idempotent, scope: 'network' }
  }
  async get(ref, signal) {
    const shape = validateRefShape(ref)
    if (bytesToHex(shape.code) !== bytesToHex(this.wasmHash)) throw new MediaError('UNSUPPORTED', 'Unapproved object code hash')
    const F = await import('@freenetorg/freenet-stdlib')
    const key = new F.ContractKey(Array.from(shape.key), Array.from(this.wasmHash))
    const out = await this.serialize((client) => client.get(new F.GetRequest(key, false, false)), signal)
    const state = out?.state instanceof Uint8Array ? Uint8Array.from(out.state) : Uint8Array.from(out?.state || [])
    // Verify code, params, key, length and SHA-256 commitment before returning.
    verifyObjectState(shape, state, this.wasmHash)
    this.stats.gets++
    this.stats.bytesGet += state.length
    return { ref: shape, state, params: encodeParams(shape.kind, state) }
  }
}
