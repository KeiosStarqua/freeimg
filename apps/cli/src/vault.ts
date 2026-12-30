// Local identity vault crypto, compatible with the web vault envelope:
// PBKDF2-SHA256 (310k) + AES-256-GCM, base64url encoded JSON envelope.
import { createCipheriv, createDecipheriv, pbkdf2Sync, randomBytes as nodeRandomBytes } from 'node:crypto'
import { b64uDecode, b64uEncode } from '@freeimg/protocol'

export interface VaultDeviceKey {
  seed: string
  pub: string
}

export interface VaultPayload {
  v: 1
  seed: string
  devices?: VaultDeviceKey[]
  createdAt: number
}

interface VaultEnvelope {
  v: 1
  kdf: { alg: 'pbkdf2-sha256'; iterations: number; salt: string }
  cipher: { alg: 'aes-256-gcm'; nonce: string; ciphertext: string }
}

const ITERATIONS = 310_000
const TAG_BYTES = 16

function deriveKey(passphrase: string, salt: Uint8Array, iterations: number) {
  return pbkdf2Sync(passphrase, salt, iterations, 32, 'sha256')
}

export function encryptVault(payload: VaultPayload, passphrase: string): string {
  if (!passphrase || passphrase.length < 8) throw new Error('Use a passphrase of at least 8 characters.')
  const salt = new Uint8Array(nodeRandomBytes(16))
  const nonce = new Uint8Array(nodeRandomBytes(12))
  const key = deriveKey(passphrase, salt, ITERATIONS)
  const cipher = createCipheriv('aes-256-gcm', key, nonce)
  const ciphertext = new Uint8Array(cipher.update(JSON.stringify(payload), 'utf8'))
  const tail = new Uint8Array(cipher.final())
  const tag = new Uint8Array(cipher.getAuthTag())
  const out = new Uint8Array(ciphertext.length + tail.length + tag.length)
  out.set(ciphertext, 0)
  out.set(tail, ciphertext.length)
  out.set(tag, ciphertext.length + tail.length)
  const envelope: VaultEnvelope = {
    v: 1,
    kdf: { alg: 'pbkdf2-sha256', iterations: ITERATIONS, salt: b64uEncode(salt) },
    cipher: { alg: 'aes-256-gcm', nonce: b64uEncode(nonce), ciphertext: b64uEncode(out) },
  }
  return b64uEncode(new TextEncoder().encode(JSON.stringify(envelope)))
}

export function decryptVault(blob: string, passphrase: string): VaultPayload {
  let envelope: VaultEnvelope
  try {
    envelope = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(b64uDecode(blob)))
  } catch {
    throw new Error('The stored identity vault is corrupted.')
  }
  if (
    !envelope ||
    envelope.v !== 1 ||
    envelope.kdf?.alg !== 'pbkdf2-sha256' ||
    envelope.cipher?.alg !== 'aes-256-gcm' ||
    !Number.isSafeInteger(envelope.kdf.iterations) ||
    envelope.kdf.iterations < 10_000 ||
    envelope.kdf.iterations > 2_000_000
  )
    throw new Error('The stored identity vault is corrupted.')
  try {
    const salt = b64uDecode(envelope.kdf.salt)
    const nonce = b64uDecode(envelope.cipher.nonce)
    const data = b64uDecode(envelope.cipher.ciphertext)
    if (salt.length !== 16 || nonce.length !== 12 || data.length < TAG_BYTES) throw new Error('bad envelope')
    const key = deriveKey(passphrase, salt, envelope.kdf.iterations)
    const ciphertext = data.subarray(0, data.length - TAG_BYTES)
    const tag = data.subarray(data.length - TAG_BYTES)
    const decipher = createDecipheriv('aes-256-gcm', key, nonce)
    decipher.setAuthTag(tag)
    const plain = new Uint8Array(decipher.update(ciphertext))
    const tail = new Uint8Array(decipher.final())
    const merged = new Uint8Array(plain.length + tail.length)
    merged.set(plain, 0)
    merged.set(tail, plain.length)
    const payload = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(merged))
    if (!payload || payload.v !== 1 || typeof payload.seed !== 'string') throw new Error('bad payload')
    b64uDecode(payload.seed)
    return payload as VaultPayload
  } catch {
    throw new Error('Wrong passphrase or corrupted vault.')
  }
}
