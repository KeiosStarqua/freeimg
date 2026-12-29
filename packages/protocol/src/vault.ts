// Client for the Freenet user-vault delegate: it keeps the browser-encrypted
// identity vault in the node's per-app secret store so the website can reopen
// the identity without Web Storage. The ciphertext never leaves the browser
// decrypted; the delegate only validates and stores the base64url blob.
import { blake3 } from '@noble/hashes/blake3.js'
import * as CR from '@freenetorg/freenet-stdlib/client-request'
import * as Common from '@freenetorg/freenet-stdlib/common'
import { concatBytes } from './crypto.ts'
import { ProtocolError } from './errors.ts'
import { openFreenetWs, type FreenetWsClient } from './transport.ts'

const enc = new TextEncoder()
const dec = new TextDecoder()
const VAULT = /^[A-Za-z0-9_-]{1,12000}$/
const CIPHER = Array.from(blake3(enc.encode('fimgur.user.vault.cipher.v1')))
const NONCE = Array.from(blake3(enc.encode('fimgur.user.vault.nonce.v1')).slice(0, 24))

export class UserVaultDelegate {
  client: any
  wasm: Uint8Array
  timeoutMs: number
  wasmHash: Uint8Array
  params = new Uint8Array(0)
  key: any
  registered = false
  tail: Promise<unknown> = Promise.resolve()
  pending: { resolve: (value: any) => void; reject: (err: unknown) => void } | null = null

  constructor(client: FreenetWsClient, wasm: Uint8Array, timeoutMs = 8000) {
    if (!(wasm instanceof Uint8Array) || !wasm.length)
      throw new ProtocolError('INVALID', 'User vault delegate WASM missing')
    this.client = client
    this.wasm = Uint8Array.from(wasm)
    this.timeoutMs = timeoutMs
    this.wasmHash = blake3(this.wasm)
    this.key = new CR.DelegateKeyT(
      Array.from(blake3(concatBytes(this.wasmHash, this.params))),
      Array.from(this.wasmHash),
    )
  }

  handleResponse(response: any) {
    const pending = this.pending
    if (!pending) return
    this.pending = null
    pending.resolve(response)
  }

  send(type: any, body: any): Promise<any> {
    const task = this.tail.then(
      () =>
        new Promise<any>((resolve, reject) => {
          const timer = setTimeout(() => {
            if (this.pending?.reject === reject) this.pending = null
            reject(new ProtocolError('TIMEOUT', 'User vault delegate timed out'))
          }, this.timeoutMs)
          this.pending = {
            resolve: (value) => {
              clearTimeout(timer)
              resolve(value)
            },
            reject: (err) => {
              clearTimeout(timer)
              reject(err)
            },
          }
          try {
            this.client.sendRequest(
              new CR.ClientRequestT(
                CR.ClientRequestType.DelegateRequest,
                new CR.DelegateRequestT(type, body),
              ),
            )
          } catch (e) {
            clearTimeout(timer)
            this.pending = null
            reject(e)
          }
        }),
    )
    this.tail = task.catch(() => {})
    return task
  }

  async register(): Promise<void> {
    if (this.registered) return
    const code = new CR.DelegateCodeT(Array.from(this.wasm), Array.from(this.wasmHash))
    const delegate = new CR.WasmDelegateV1T(Array.from(this.params), code, this.key)
    const container = new CR.DelegateContainerT(CR.DelegateType.WasmDelegateV1, delegate)
    await this.send(
      CR.DelegateRequestType.RegisterDelegate,
      new CR.RegisterDelegateT(container, CIPHER, NONCE),
    )
    this.registered = true
  }

  async call(request: unknown): Promise<any> {
    await this.register()
    const msg = new CR.InboundDelegateMsgT(
      CR.InboundDelegateMsgType.common_ApplicationMessage,
      new Common.ApplicationMessageT(Array.from(enc.encode(JSON.stringify(request))), [], false),
    )
    const out: any = await this.send(
      CR.DelegateRequestType.ApplicationMessages,
      new CR.ApplicationMessagesT(this.key, Array.from(this.params), [msg]),
    )
    for (const value of out?.values || []) {
      const payload = value?.inbound?.payload
      if (!payload) continue
      try {
        return JSON.parse(dec.decode(Uint8Array.from(payload)))
      } catch {}
    }
    throw new ProtocolError('INVALID', 'User vault delegate returned no reply')
  }

  async get(): Promise<string | null> {
    const reply = await this.call({ op: 'get' })
    if (!reply?.ok) throw new ProtocolError('INVALID', 'User vault delegate refused: ' + reply?.error)
    if (reply.vault == null) return null
    if (typeof reply.vault !== 'string' || !VAULT.test(reply.vault))
      throw new ProtocolError('INVALID', 'User vault delegate returned an invalid vault')
    return reply.vault
  }

  async set(vault: string): Promise<void> {
    if (!VAULT.test(vault)) throw new ProtocolError('INVALID', 'Invalid vault payload')
    const reply = await this.call({ op: 'set', vault })
    if (!reply?.ok) throw new ProtocolError('INVALID', 'User vault delegate refused: ' + reply?.error)
  }

  async clear(): Promise<void> {
    const reply = await this.call({ op: 'clear' })
    if (!reply?.ok) throw new ProtocolError('INVALID', 'User vault delegate refused: ' + reply?.error)
  }
}

export async function connectUserVaultDelegate({
  url,
  wasm,
  timeoutMs = 8000,
}: {
  url: string
  wasm: Uint8Array
  timeoutMs?: number
}): Promise<UserVaultDelegate> {
  let delegate: UserVaultDelegate | null = null
  const client = await openFreenetWs(url, {
    timeoutMs: 9000,
    onDelegateResponse: (response: any) => delegate?.handleResponse(response),
  })
  delegate = new UserVaultDelegate(client, wasm, timeoutMs)
  return delegate
}
