// Client-side encryption for the identity vault stored in the user-vault
// delegate. PBKDF2-SHA256 + AES-256-GCM via WebCrypto; the delegate only ever
// receives the base64url envelope, never the seed or passphrase.
import {
  b64uDecode,
  b64uEncode,
  hexToBytes,
  bytesToHex,
  randomBytes,
} from '@freeimg/protocol'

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

const enc = new TextEncoder()
const dec = new TextDecoder('utf-8', { fatal: true })
const ITERATIONS = 310_000

async function deriveKey(passphrase: string, salt: Uint8Array, iterations: number) {
  const base = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encryptVault(payload: VaultPayload, passphrase: string): Promise<string> {
  if (!passphrase || passphrase.length < 8) throw Error('Use a passphrase of at least 8 characters.')
  const salt = randomBytes(16)
  const nonce = randomBytes(12)
  const key = await deriveKey(passphrase, salt, ITERATIONS)
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: nonce as BufferSource },
      key,
      enc.encode(JSON.stringify(payload)),
    ),
  )
  const envelope: VaultEnvelope = {
    v: 1,
    kdf: { alg: 'pbkdf2-sha256', iterations: ITERATIONS, salt: b64uEncode(salt) },
    cipher: { alg: 'aes-256-gcm', nonce: b64uEncode(nonce), ciphertext: b64uEncode(ciphertext) },
  }
  return b64uEncode(enc.encode(JSON.stringify(envelope)))
}

export async function decryptVault(blob: string, passphrase: string): Promise<VaultPayload> {
  let envelope: VaultEnvelope
  try {
    envelope = JSON.parse(dec.decode(b64uDecode(blob)))
  } catch {
    throw Error('The stored identity vault is corrupted.')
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
    throw Error('The stored identity vault is corrupted.')
  try {
    const salt = b64uDecode(envelope.kdf.salt)
    const nonce = b64uDecode(envelope.cipher.nonce)
    if (salt.length !== 16 || nonce.length !== 12) throw Error('bad envelope')
    const key = await deriveKey(passphrase, salt, envelope.kdf.iterations)
    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: nonce as BufferSource },
      key,
      b64uDecode(envelope.cipher.ciphertext) as BufferSource,
    )
    const payload = JSON.parse(dec.decode(new Uint8Array(plaintext)))
    if (!payload || payload.v !== 1 || typeof payload.seed !== 'string') throw Error('bad payload')
    b64uDecode(payload.seed)
    return payload as VaultPayload
  } catch {
    throw Error('Wrong passphrase or corrupted vault.')
  }
}

/** Accept a recovery key as hex, base64url, or whitespace-separated hex. */
export function parseSeedInput(input: string): Uint8Array {
  const clean = input.trim().replace(/\s+/g, '')
  if (!clean) throw Error('Enter your recovery key.')
  let bytes: Uint8Array
  if (/^[0-9a-fA-F]{64}$/.test(clean)) bytes = hexToBytes(clean.toLowerCase())
  else {
    try {
      bytes = b64uDecode(clean)
    } catch {
      throw Error('Recovery key must be 64 hex characters or a base64url seed.')
    }
  }
  if (bytes.length !== 32) throw Error('Recovery key must decode to 32 bytes.')
  return bytes
}

export function seedToRecovery(seed: Uint8Array): string {
  return bytesToHex(seed)
}
