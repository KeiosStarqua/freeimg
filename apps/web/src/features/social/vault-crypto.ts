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

interface VaultCipher {
  alg: 'aes-256-gcm'
  nonce: string
  ciphertext: string
}

interface VaultKeySlot {
  kdf: 'raw' | { alg: 'pbkdf2-sha256'; iterations: number; salt: string }
  cipher: VaultCipher
}

interface VaultEnvelope {
  v: 1
  kdf: { alg: 'pbkdf2-sha256'; iterations: number; salt: string }
  cipher: VaultCipher
}

interface VaultEnvelopeV2 {
  v: 2
  cipher: VaultCipher
  slots: VaultKeySlot[]
}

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

async function importRawKey(secret: string) {
  let bytes: Uint8Array
  try {
    bytes = b64uDecode(secret)
  } catch {
    return null
  }
  if (bytes.length !== 32) return null
  return crypto.subtle.importKey('raw', bytes as BufferSource, { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt',
  ])
}

async function encryptBytes(key: CryptoKey, bytes: Uint8Array): Promise<VaultCipher> {
  const nonce = randomBytes(12)
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce as BufferSource }, key, bytes as BufferSource),
  )
  return {
    alg: 'aes-256-gcm',
    nonce: b64uEncode(nonce),
    ciphertext: b64uEncode(ciphertext),
  }
}

async function decryptBytes(key: CryptoKey, cipher: VaultCipher) {
  const nonce = b64uDecode(cipher.nonce)
  if (nonce.length !== 12) throw Error('bad nonce')
  return new Uint8Array(
    await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: nonce as BufferSource },
      key,
      b64uDecode(cipher.ciphertext) as BufferSource,
    ),
  )
}

async function wrapDataKey(slotKey: CryptoKey, dataKey: Uint8Array): Promise<VaultCipher> {
  return encryptBytes(slotKey, dataKey)
}

function parsePayload(bytes: Uint8Array): VaultPayload {
  const payload = JSON.parse(dec.decode(bytes))
  if (!payload || payload.v !== 1 || typeof payload.seed !== 'string') throw Error('bad payload')
  b64uDecode(payload.seed)
  return payload as VaultPayload
}

function validIterations(iterations: unknown): iterations is number {
  return (
    Number.isSafeInteger(iterations) &&
    (iterations as number) >= 10_000 &&
    (iterations as number) <= 2_000_000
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

// V2 encrypts the payload once with a random data key and wraps that key with
// the recovery key and a device-bound auto-unlock secret. Auto unlock uses the
// raw device slot (no KDF) so opening a saved identity is instant.
export async function encryptVaultV2(
  payload: VaultPayload,
  recoverySecret: string,
  deviceSecret: string,
  extraSecrets: string[] = [],
): Promise<string> {
  if (!recoverySecret) throw Error('Recovery key is required.')
  const dataKey = randomBytes(32)
  const dataCryptoKey = await crypto.subtle.importKey(
    'raw',
    dataKey as BufferSource,
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt'],
  )
  const cipher = await encryptBytes(dataCryptoKey, enc.encode(JSON.stringify(payload)))
  const slots: VaultKeySlot[] = []

  const deviceKey = await importRawKey(deviceSecret)
  if (!deviceKey) throw Error('Device unlock secret must be 32 base64url bytes.')
  slots.push({ kdf: 'raw', cipher: await wrapDataKey(deviceKey, dataKey) })

  for (const secret of new Set([recoverySecret, ...extraSecrets])) {
    if (!secret) continue
    const salt = randomBytes(16)
    const key = await deriveKey(secret, salt, ITERATIONS)
    slots.push({
      kdf: { alg: 'pbkdf2-sha256', iterations: ITERATIONS, salt: b64uEncode(salt) },
      cipher: await wrapDataKey(key, dataKey),
    })
  }

  const envelope: VaultEnvelopeV2 = { v: 2, cipher, slots }
  return b64uEncode(enc.encode(JSON.stringify(envelope)))
}

const WRONG_VAULT = 'Wrong passphrase or corrupted vault.'

function validSlot(slot: unknown): slot is VaultKeySlot {
  if (!slot || typeof slot !== 'object') return false
  const s = slot as Partial<VaultKeySlot>
  if (!s.cipher || s.cipher.alg !== 'aes-256-gcm') return false
  if (s.kdf === 'raw') return true
  return (
    !!s.kdf &&
    typeof s.kdf === 'object' &&
    s.kdf.alg === 'pbkdf2-sha256' &&
    validIterations(s.kdf.iterations)
  )
}

type RawVaultEnvelope = {
  v?: unknown
  kdf?: { alg?: unknown; iterations?: unknown; salt?: string }
  cipher?: { alg?: unknown; nonce?: string; ciphertext?: string }
  slots?: unknown
}

export async function decryptVault(blob: string, passphrase: string): Promise<VaultPayload> {
  let raw: unknown
  try {
    raw = JSON.parse(dec.decode(b64uDecode(blob)))
  } catch {
    throw Error('The stored identity vault is corrupted.')
  }
  if (!raw || typeof raw !== 'object') throw Error('The stored identity vault is corrupted.')
  const envelope = raw as RawVaultEnvelope
  if (envelope.v !== 1 && envelope.v !== 2) {
    throw Error('The stored identity vault is corrupted.')
  }
  if (envelope.v === 1) {
    const kdf = envelope.kdf
    const cipher = envelope.cipher
    if (
      kdf?.alg !== 'pbkdf2-sha256' ||
      cipher?.alg !== 'aes-256-gcm' ||
      !validIterations(kdf.iterations) ||
      !kdf.salt
    ) {
      throw Error('The stored identity vault is corrupted.')
    }
    try {
      const salt = b64uDecode(kdf.salt)
      if (salt.length !== 16) throw Error('bad envelope')
      const key = await deriveKey(passphrase, salt, kdf.iterations)
      return parsePayload(await decryptBytes(key, cipher as VaultCipher))
    } catch {
      throw Error(WRONG_VAULT)
    }
  }

  const slots = envelope.slots
  const cipher = envelope.cipher
  if (
    !Array.isArray(slots) ||
    !slots.length ||
    cipher?.alg !== 'aes-256-gcm' ||
    !slots.every(validSlot)
  ) {
    throw Error('The stored identity vault is corrupted.')
  }
  try {
    // Raw device slots go first so auto unlock skips PBKDF2 entirely.
    const ordered = [...(slots as VaultKeySlot[])].sort(
      (a, b) => Number(b.kdf === 'raw') - Number(a.kdf === 'raw'),
    )
    for (const slot of ordered) {
      let slotKey: CryptoKey | null = null
      if (slot.kdf === 'raw') {
        slotKey = await importRawKey(passphrase)
      } else {
        const salt = b64uDecode(slot.kdf.salt)
        if (salt.length !== 16) continue
        slotKey = await deriveKey(passphrase, salt, slot.kdf.iterations)
      }
      if (!slotKey) continue
      try {
        const dataKey = await decryptBytes(slotKey, slot.cipher)
        if (dataKey.length !== 32) continue
        const dataCryptoKey = await crypto.subtle.importKey(
          'raw',
          dataKey as BufferSource,
          { name: 'AES-GCM' },
          false,
          ['decrypt'],
        )
        return parsePayload(await decryptBytes(dataCryptoKey, cipher as VaultCipher))
      } catch {
        // Try the next slot.
      }
    }
  } catch {
    // Fall through to the shared error below.
  }
  throw Error(WRONG_VAULT)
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
