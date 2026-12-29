// Ed25519 signatures, key helpers and private payload encryption for Fimgur.
import { ed25519, x25519 } from '@noble/curves/ed25519.js'
import { gcm } from '@noble/ciphers/aes.js'
import { hkdf } from '@noble/hashes/hkdf.js'
import { sha256 as nobleSha256 } from '@noble/hashes/sha2.js'
import { blake3 } from '@noble/hashes/blake3.js'
import { randomBytes } from '@noble/hashes/utils.js'
import { canonicalJson, withoutSignature } from './canonical.ts'
import { ProtocolError } from './errors.ts'

export const SIG_PREFIX = 'fimgur.sig.v1\n'

const textEnc = new TextEncoder()
const textDec = new TextDecoder('utf-8', { fatal: true })

export function bytesToHex(bytes: Uint8Array): string {
  let out = ''
  for (const b of bytes) out += b.toString(16).padStart(2, '0')
  return out
}

export function hexToBytes(hex: string): Uint8Array {
  if (typeof hex !== 'string' || hex.length % 2 || !/^[0-9a-f]*$/.test(hex))
    throw new ProtocolError('INVALID', 'Invalid lowercase hex')
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return out
}

export function b64uEncode(bytes: Uint8Array): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  let out = ''
  let i = 0
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2]
    out += alphabet[(n >> 18) & 63] + alphabet[(n >> 12) & 63] + alphabet[(n >> 6) & 63] + alphabet[n & 63]
  }
  const rem = bytes.length - i
  if (rem === 1) {
    const n = bytes[i] << 16
    out += alphabet[(n >> 18) & 63] + alphabet[(n >> 12) & 63]
  } else if (rem === 2) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8)
    out += alphabet[(n >> 18) & 63] + alphabet[(n >> 12) & 63] + alphabet[(n >> 6) & 63]
  }
  return out
}

export function b64uDecode(text: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  if (typeof text !== 'string' || !/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1)
    throw new ProtocolError('INVALID', 'Invalid base64url')
  const out: number[] = []
  let buffer = 0
  let bits = 0
  for (const ch of text) {
    const v = alphabet.indexOf(ch)
    if (v < 0) throw new ProtocolError('INVALID', 'Invalid base64url')
    buffer = (buffer << 6) | v
    bits += 6
    if (bits >= 8) {
      bits -= 8
      out.push((buffer >> bits) & 0xff)
    }
  }
  if (bits && (buffer & ((1 << bits) - 1)) !== 0) throw new ProtocolError('INVALID', 'Non-canonical base64url')
  return Uint8Array.from(out)
}

export function sha256Bytes(bytes: Uint8Array): Uint8Array {
  return nobleSha256(bytes)
}

export function sha256Hex(bytes: Uint8Array): string {
  return bytesToHex(sha256Bytes(bytes))
}

export function shardFor(material: string): string {
  return sha256Bytes(textEnc.encode(material))[0].toString(16).padStart(2, '0')
}

export function concatBytes(...parts: Uint8Array[]): Uint8Array {
  let total = 0
  for (const p of parts) total += p.length
  const out = new Uint8Array(total)
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

/** Derive the Freenet contract instance key: blake3(codeHash || params). */
export function deriveContractKey(params: Uint8Array, codeHash: Uint8Array): Uint8Array {
  return blake3(concatBytes(codeHash, params))
}

export interface KeyPair {
  secretKey: Uint8Array
  publicKey: Uint8Array
  publicKeyHex: string
}

export function generateKeyPair(): KeyPair {
  const kp = ed25519.keygen()
  return {
    secretKey: kp.secretKey,
    publicKey: kp.publicKey,
    publicKeyHex: bytesToHex(kp.publicKey),
  }
}

export function keyPairFromSeed(seed: Uint8Array): KeyPair {
  if (!(seed instanceof Uint8Array) || seed.length !== 32)
    throw new ProtocolError('INVALID', 'Ed25519 seed must be 32 bytes')
  const publicKey = ed25519.getPublicKey(seed)
  return { secretKey: seed, publicKey, publicKeyHex: bytesToHex(publicKey) }
}

export function signingMessage(domain: string, payload: unknown): Uint8Array {
  return concatBytes(
    textEnc.encode(SIG_PREFIX),
    textEnc.encode(domain),
    Uint8Array.of(10),
    textEnc.encode(canonicalJson(payload)),
  )
}

export function signPayload(secretKey: Uint8Array, domain: string, payload: unknown): string {
  return bytesToHex(ed25519.sign(signingMessage(domain, payload), secretKey))
}

export function verifyPayload(publicKeyHex: string, domain: string, payload: unknown, signatureHex: string): boolean {
  try {
    const pk = hexToBytes(publicKeyHex)
    if (pk.length !== 32 || signatureHex.length !== 128) return false
    const sig = hexToBytes(signatureHex)
    if (sig.length !== 64) return false
    return ed25519.verify(sig, signingMessage(domain, payload), pk)
  } catch {
    return false
  }
}

export function signState<T extends Record<string, unknown>>(
  stateWithoutSignature: T,
  secretKey: Uint8Array,
  domain: string,
): T & { signature: string } {
  const signature = signPayload(secretKey, domain, stateWithoutSignature)
  return { ...stateWithoutSignature, signature }
}

export function verifyStateSignature(
  state: Record<string, unknown>,
  publicKeyHex: string,
  domain: string,
): boolean {
  const sig = state.signature
  if (typeof sig !== 'string') return false
  try {
    return verifyPayload(publicKeyHex, domain, withoutSignature(state), sig)
  } catch {
    return false
  }
}

// ---- private collections + private inbox ----

const GCM_TAG = 16

function collectionKey(secretKey: Uint8Array): Uint8Array {
  const salt = sha256Bytes(textEnc.encode('fimgur.private-collection.salt.v1'))
  return hkdf(nobleSha256, secretKey, salt, textEnc.encode('Fimgur/v1/private-collection'), 32)
}

export interface EncryptedPayload {
  alg: 'aes-256-gcm'
  nonce: string
  ciphertext: string
}

export function sealPrivateCollection(
  secretKey: Uint8Array,
  owner: string,
  collectionId: string,
  payload: { name: string; description?: string; entries: unknown[] },
): EncryptedPayload {
  const nonce = randomBytes(12)
  const key = collectionKey(secretKey)
  const aad = textEnc.encode(`fimgur.collection.private.v1\n${owner}\n${collectionId}`)
  const plaintext = textEnc.encode(canonicalJson(payload))
  const ciphertext = gcm(key, nonce, aad).encrypt(plaintext)
  return { alg: 'aes-256-gcm', nonce: b64uEncode(nonce), ciphertext: b64uEncode(ciphertext) }
}

export function openPrivateCollection(
  secretKey: Uint8Array,
  owner: string,
  collectionId: string,
  encrypted: EncryptedPayload,
): { name: string; description?: string; entries: any[] } {
  if (!encrypted || encrypted.alg !== 'aes-256-gcm') throw new ProtocolError('UNSUPPORTED', 'Unsupported encryption')
  const nonce = b64uDecode(encrypted.nonce)
  if (nonce.length !== 12) throw new ProtocolError('INVALID', 'Invalid nonce')
  const key = collectionKey(secretKey)
  const aad = textEnc.encode(`fimgur.collection.private.v1\n${owner}\n${collectionId}`)
  try {
    const plaintext = gcm(key, nonce, aad).decrypt(b64uDecode(encrypted.ciphertext))
    return JSON.parse(textDec.decode(plaintext))
  } catch {
    throw new ProtocolError('INVALID', 'Cannot decrypt private collection')
  }
}

function x25519Shared(secretKey: Uint8Array, otherPublicKeyHex: string, ownPublicHex: string, otherPublic: Uint8Array, messageId: string): Uint8Array {
  const myPriv = ed25519.utils.toMontgomerySecret(secretKey)
  const theirPub = ed25519.utils.toMontgomery(otherPublic)
  const shared = x25519.getSharedSecret(myPriv, theirPub)
  // Bind both identities so a shared secret is only valid for this pair.
  const peers = [ownPublicHex, otherPublicKeyHex].sort()
  const salt = sha256Bytes(textEnc.encode(peers.join('|')))
  return hkdf(nobleSha256, shared, salt, textEnc.encode(`Fimgur/v1/private-message/${messageId}`), 32)
}

export function encryptPrivateMessage(
  senderSecretKey: Uint8Array,
  senderId: string,
  recipientId: string,
  messageId: string,
  plaintext: string,
): string {
  const nonce = randomBytes(12)
  const recipientPub = hexToBytes(recipientId)
  const key = x25519Shared(senderSecretKey, recipientId, senderId, recipientPub, messageId)
  const aad = textEnc.encode(`fimgur.private-message.v1\n${senderId}\n${recipientId}\n${messageId}`)
  const ct = gcm(key, nonce, aad).encrypt(textEnc.encode(plaintext))
  const combined = new Uint8Array(12 + ct.length)
  combined.set(nonce)
  combined.set(ct, 12)
  return b64uEncode(combined)
}

export function decryptPrivateMessage(
  secretKey: Uint8Array,
  record: { senderId: string; recipientId: string; messageId: string; ciphertext: string },
): string {
  const ownPub = bytesToHex(ed25519.getPublicKey(secretKey))
  let otherId: string
  if (ownPub === record.recipientId) otherId = record.senderId
  else if (ownPub === record.senderId) otherId = record.recipientId
  else throw new ProtocolError('INVALID', 'Key does not belong to this conversation')
  const key = x25519Shared(secretKey, otherId, ownPub, hexToBytes(otherId), record.messageId)
  const combined = b64uDecode(record.ciphertext)
  if (combined.length < 12 + GCM_TAG) throw new ProtocolError('INVALID', 'Ciphertext too short')
  const nonce = combined.subarray(0, 12)
  const ct = combined.subarray(12)
  const aad = textEnc.encode(`fimgur.private-message.v1\n${record.senderId}\n${record.recipientId}\n${record.messageId}`)
  try {
    return textDec.decode(gcm(key, nonce, aad).decrypt(ct))
  } catch {
    throw new ProtocolError('INVALID', 'Cannot decrypt private message')
  }
}

export { randomBytes }
