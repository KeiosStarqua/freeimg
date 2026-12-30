// Contract transports for Fimgur social contracts: in-memory for tests/dev,
// and the Freenet websocket API for real nodes.
import { canonicalBytes } from './canonical.ts'
import {
  bytesToHex,
  deriveContractKey,
  type KeyPair,
} from './crypto.ts'
import { ProtocolError } from './errors.ts'
import {
  SOCIAL_WASM_CODE_HASH,
  SOCIAL_WASM_CODE_HASH_HEX,
  parseParams,
} from './params.ts'
import { mergeStates, parseAndValidateState } from './schema.ts'

export interface PutOptions {
  /** Contract is known to be fresh (new random id); skip the existence GET. */
  create?: boolean
}

export interface SocialTransport {
  put(params: Uint8Array, state: Uint8Array, options?: PutOptions): Promise<{ key: string; idempotent?: boolean }>
  update(params: Uint8Array, state: Uint8Array): Promise<{ key: string }>
  get(params: Uint8Array): Promise<Uint8Array | null>
}

export class MemorySocialTransport implements SocialTransport {
  store = new Map<string, { params: Uint8Array; state: Uint8Array }>()
  codeHash: Uint8Array
  offline = false
  stats = { puts: 0, gets: 0, updates: 0 }

  constructor({ codeHash = SOCIAL_WASM_CODE_HASH }: { codeHash?: Uint8Array } = {}) {
    this.codeHash = codeHash
  }

  keyFor(params: Uint8Array): string {
    return bytesToHex(deriveContractKey(params, this.codeHash))
  }

  async get(params: Uint8Array): Promise<Uint8Array | null> {
    if (this.offline) throw new ProtocolError('OFFLINE', 'Transport offline')
    this.stats.gets++
    const entry = this.store.get(this.keyFor(params))
    if (!entry) return null
    // Verify before returning, like the real client does after sync.
    parseAndValidateState(parseParams(entry.params), entry.state)
    return Uint8Array.from(entry.state)
  }

  private apply(params: Uint8Array, state: Uint8Array) {
    if (this.offline) throw new ProtocolError('OFFLINE', 'Transport offline')
    const p = parseParams(params)
    parseAndValidateState(p, state)
    const key = this.keyFor(params)
    const existing = this.store.get(key)
    const merged = mergeStates(p, existing?.state ?? null, [state])
    const idempotent = !!existing && existing.state.length === merged.length && existing.state.every((b, i) => b === merged[i])
    if (!existing) this.store.set(key, { params: Uint8Array.from(params), state: merged })
    else if (!idempotent) this.store.set(key, { params: existing.params, state: merged })
    return { key, idempotent }
  }

  async put(params: Uint8Array, state: Uint8Array) {
    this.stats.puts++
    return this.apply(params, state)
  }

  async update(params: Uint8Array, state: Uint8Array) {
    this.stats.updates++
    return this.apply(params, state)
  }

  /** Raw stored bytes, including invalid/uninitialized cases if seeded directly. */
  raw(params: Uint8Array): Uint8Array | undefined {
    return this.store.get(this.keyFor(params))?.state
  }
}

export interface FreenetWsClient {
  get(req: any): Promise<any>
  put(req: any): Promise<any>
  update(req: any): Promise<any>
  sendRequest?: (request: any) => void
  ws?: { close(): void }
}

export async function openFreenetWs(
  url: string,
  {
    timeoutMs = 9000,
    onNotify = (_key?: string) => {},
    onDelegateResponse = (_response: any) => {},
  }: {
    timeoutMs?: number
    onNotify?: (key?: string) => void
    onDelegateResponse?: (response: any) => void
  } = {},
): Promise<FreenetWsClient> {
  const F = await import('@freenetorg/freenet-stdlib')
  const noop = () => {}
  return new Promise((resolve, reject) => {
    let settled = false
    const client: any = new (F as any).FreenetWsApi(
      new URL(url),
      {
        onContractPut: noop,
        onContractGet: noop,
        onContractUpdate: noop,
        onContractNotFound: noop,
        onContractUpdateNotification: (r: any) => {
          try {
            onNotify(r?.key?.encode?.() ?? null)
          } catch {}
        },
        onDelegateResponse: (response: any) => onDelegateResponse(response),
        onErr: () => {},
        onOpen: () => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          resolve(client)
        },
        onClose: () => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          reject(new Error('Freenet disconnected'))
        },
      },
      '',
    )
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      try {
        client.ws?.close()
      } catch {}
      reject(new Error('Freenet connection timeout'))
    }, timeoutMs)
  })
}

export class FreenetSocialTransport implements SocialTransport {
  wasm: Uint8Array
  wasmHash: Uint8Array
  client: FreenetWsClient | null
  connect?: () => Promise<FreenetWsClient>
  timeoutMs: number
  queue: Promise<unknown> = Promise.resolve()
  stats = { puts: 0, gets: 0, updates: 0 }

  constructor({
    wasm,
    wasmHash = SOCIAL_WASM_CODE_HASH,
    client = null,
    connect,
    timeoutMs = 30_000,
  }: {
    wasm: Uint8Array
    wasmHash?: Uint8Array | string
    client?: FreenetWsClient | null
    connect?: () => Promise<FreenetWsClient>
    timeoutMs?: number
  }) {
    if (!(wasm instanceof Uint8Array) || !wasm.length) throw new ProtocolError('INVALID', 'Social contract WASM missing')
    this.wasm = Uint8Array.from(wasm)
    if (typeof wasmHash === 'string') {
      if (!/^[0-9a-f]{64}$/.test(wasmHash)) throw new ProtocolError('INVALID', 'Invalid wasm hash')
      this.wasmHash = Uint8Array.from(wasmHash.match(/../g)!.map((h) => parseInt(h, 16)))
    } else {
      this.wasmHash = Uint8Array.from(wasmHash)
    }
    if (bytesToHex(this.wasmHash) !== SOCIAL_WASM_CODE_HASH_HEX)
      throw new ProtocolError('UNSUPPORTED', 'Unexpected social contract WASM hash')
    this.client = client
    this.connect = connect
    this.timeoutMs = timeoutMs
  }

  async rawClient(): Promise<FreenetWsClient> {
    if (this.client) {
      const ws = (this.client as any).ws
      if (!ws || ws.readyState === undefined || ws.readyState === 1) return this.client
      this.resetClient()
    }
    if (!this.connect) throw new ProtocolError('OFFLINE', 'No Freenet connection')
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

  serialize<T>(fn: (client: FreenetWsClient) => Promise<T>, signal?: AbortSignal): Promise<T> {
    const attempt = (client: FreenetWsClient) =>
      new Promise<T>((resolve, reject) => {
        let done = false
        const finish = (err: unknown, value?: T) => {
          if (done) return
          done = true
          clearTimeout(timer)
          signal?.removeEventListener?.('abort', onAbort)
          if (err) reject(err instanceof ProtocolError ? err : this.classify(err))
          else resolve(value as T)
        }
        const onAbort = () => {
          this.resetClient()
          finish(new ProtocolError('OFFLINE', 'Request cancelled'))
        }
        const timer = setTimeout(() => {
          this.resetClient()
          finish(new ProtocolError('TIMEOUT', 'Freenet request timed out'))
        }, this.timeoutMs)
        signal?.addEventListener?.('abort', onAbort, { once: true })
        Promise.resolve()
          .then(() => fn(client))
          .then(
            (v) => finish(null, v),
            (e) => {
              if (/timeout|disconnect|closed/i.test(String((e as any)?.message || e))) this.resetClient()
              finish(e)
            },
          )
      })
    const run = async () => {
      if (signal?.aborted) throw new ProtocolError('OFFLINE', 'Request cancelled')
      for (let retried = false; ; retried = true) {
        const client = await this.rawClient()
        try {
          return await attempt(client)
        } catch (e) {
          // Websocket can close between reuse and response; retry once on a fresh connection.
          if (retried || signal?.aborted || !/closed|disconnect/i.test(String((e as any)?.message || e)))
            throw e
        }
      }
    }
    const p = this.queue.then(run, run)
    this.queue = p.catch(() => {})
    return p
  }

  classify(e: unknown): ProtocolError {
    if (e instanceof ProtocolError) return e
    const msg = String((e as any)?.message || e)
    if (/not found|missing contract|unknown contract/i.test(msg)) return new ProtocolError('NOT_FOUND', 'Contract not found')
    if (/timeout/i.test(msg)) return new ProtocolError('TIMEOUT', 'Freenet request timed out')
    if (/disconnect|closed|connect/i.test(msg)) return new ProtocolError('OFFLINE', msg)
    if (/invalid|verification|hash|reject/i.test(msg)) return new ProtocolError('INVALID', msg)
    return new ProtocolError('INVALID', msg)
  }

  contractKey(params: Uint8Array): Uint8Array {
    return deriveContractKey(params, this.wasmHash)
  }

  async get(params: Uint8Array, signal?: AbortSignal): Promise<Uint8Array | null> {
    const keyBytes = this.contractKey(params)
    const F: any = await import('@freenetorg/freenet-stdlib')
    const key = new F.ContractKey(Array.from(keyBytes), Array.from(this.wasmHash))
    try {
      const out = await this.serialize((client) => client.get(new F.GetRequest(key, false, false)), signal)
      this.stats.gets++
      const raw = out?.state
      const bytes = raw instanceof Uint8Array ? Uint8Array.from(raw) : Uint8Array.from(raw || [])
      if (!bytes.length) return null
      parseAndValidateState(parseParams(params), bytes)
      return bytes
    } catch (e) {
      if (e instanceof ProtocolError && e.code === 'NOT_FOUND') return null
      throw e
    }
  }

  private async putRaw(client: FreenetWsClient, params: Uint8Array, state: Uint8Array) {
    const F: any = await import('@freenetorg/freenet-stdlib')
    const { ContractCodeT } = await import('@freenetorg/freenet-stdlib/common')
    const { RelatedContractsT } = await import('@freenetorg/freenet-stdlib/client-request')
    const keyBytes = this.contractKey(params)
    const key = new F.ContractKey(Array.from(keyBytes), Array.from(this.wasmHash))
    const code = new ContractCodeT(Array.from(this.wasm), Array.from(this.wasmHash))
    const contract = new F.WasmContractV1(code, Array.from(params), key)
    const container = new F.ContractContainer(F.ContractType.WasmContractV1, contract)
    const out = await client.put(new F.PutRequest(container, Array.from(state), new RelatedContractsT([]), true))
    if (out && out.key) {
      const got = typeof out.key.bytes === 'function' ? out.key.bytes() : out.key.instance?.data
      if (got && bytesToHex(got) !== bytesToHex(keyBytes)) throw new ProtocolError('INVALID', 'Unexpected Freenet contract key')
    }
    this.stats.puts++
    return { key: bytesToHex(keyBytes) }
  }

  async put(params: Uint8Array, state: Uint8Array, options?: PutOptions) {
    const p = parseParams(params)
    parseAndValidateState(p, state)
    const keyBytes = this.contractKey(params)
    return this.serialize(async (client) => {
      if (options?.create) return this.putRaw(client, params, state)
      // If the contract already exists, PUT must merge through update_state.
      try {
        const F: any = await import('@freenetorg/freenet-stdlib')
        const key = new F.ContractKey(Array.from(keyBytes), Array.from(this.wasmHash))
        const existing = await client.get(new F.GetRequest(key, false, false))
        if (existing?.state?.length) {
          this.stats.updates++
          return this.updateRaw(client, params, state)
        }
      } catch (e) {
        if (!(e instanceof ProtocolError && e.code === 'NOT_FOUND')) {
          const classified = this.classify(e)
          if (classified.code !== 'NOT_FOUND') throw classified
        }
      }
      return this.putRaw(client, params, state)
    })
  }

  private async updateRaw(client: FreenetWsClient, params: Uint8Array, state: Uint8Array) {
    const F: any = await import('@freenetorg/freenet-stdlib')
    const keyBytes = this.contractKey(params)
    const key = new F.ContractKey(Array.from(keyBytes), Array.from(this.wasmHash))
    const updateData = new F.UpdateData(F.UpdateDataType.StateUpdate, new F.StateUpdate(Array.from(state)))
    const req = new F.UpdateRequest(key, updateData)
    await client.update(req)
    return { key: bytesToHex(keyBytes) }
  }

  async update(params: Uint8Array, state: Uint8Array, signal?: AbortSignal) {
    const p = parseParams(params)
    parseAndValidateState(p, state)
    return this.serialize(async (client) => {
      this.stats.updates++
      return this.updateRaw(client, params, state)
    }, signal)
  }

  reset() {
    this.resetClient()
  }
}

export function encodeKey(key: KeyPair): string {
  return key.publicKeyHex
}

export function stateToBytes(value: unknown): Uint8Array {
  return canonicalBytes(value)
}
