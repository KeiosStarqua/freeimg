// @ts-nocheck
// Storage abstraction for FreeMedia. MemoryStore is browser/session safe;
// FileStore (separate module) adds durable disk storage for Node/custodian.
import { gcm } from '@noble/ciphers/aes.js'
import { randomBytes } from '@noble/hashes/utils.js'
import { MediaError } from './errors.ts'

const enc = new TextEncoder()

/** Simple authenticated vault helper (AES-256-GCM) for sealed job/descriptor records. */
export function createVault(key) {
  if (!(key instanceof Uint8Array) || key.length !== 32) throw new MediaError('KEY_UNAVAILABLE', 'Vault key must be 32 bytes')
  const aad = enc.encode('Freecord FreeMedia vault v1')
  return {
    seal(bytes) {
      const nonce = randomBytes(12)
      const ct = gcm(key, nonce, aad).encrypt(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes))
      const out = new Uint8Array(nonce.length + ct.length)
      out.set(nonce)
      out.set(ct, nonce.length)
      return out
    },
    open(sealed) {
      const b = sealed instanceof Uint8Array ? sealed : new Uint8Array(sealed)
      if (b.length < 12 + 16) throw new MediaError('KEY_UNAVAILABLE', 'Sealed record too short')
      try {
        return gcm(key, b.subarray(0, 12), aad).decrypt(b.subarray(12))
      } catch {
        throw new MediaError('KEY_UNAVAILABLE', 'Cannot open sealed record')
      }
    },
  }
}

export class MemoryStore {
  constructor() {
    this.map = new Map()
    this.persistent = false
  }
  get(key) {
    const v = this.map.get(key)
    return v === undefined ? undefined : Uint8Array.from(v)
  }
  set(key, bytes) {
    this.map.set(key, Uint8Array.from(bytes))
  }
  delete(key) {
    this.map.delete(key)
  }
  list(prefix = '') {
    return [...this.map.keys()].filter((k) => k.startsWith(prefix))
  }
  byteSize() {
    let n = 0
    for (const v of this.map.values()) n += v.length
    return n
  }
}
