// @ts-nocheck
// FreeMedia v1 AEAD profile fm-aesgcm-v1. Uses vetted @noble primitives only.
import { gcm } from '@noble/ciphers/aes.js'
import { hkdf } from '@noble/hashes/hkdf.js'
import { sha256 as nobleSha256 } from '@noble/hashes/sha2.js'
import { randomBytes } from '@noble/hashes/utils.js'
import { MediaError } from './errors.ts'
import { encode as cborEncode } from './cbor.ts'

export const sha256 = (bytes) => nobleSha256(bytes)
export const random = (n) => randomBytes(n)
export const TAG_BYTES = 16
export const NONCE_BYTES = 12

const textBytes = (s) => new TextEncoder().encode(s)
export const INFO = Object.freeze({
  manifest: textBytes('FreeMedia/v1/manifest'),
  data: textBytes('FreeMedia/v1/data'),
  thumbnail: textBytes('FreeMedia/v1/thumbnail'),
  hpke: textBytes('FreeMedia/v1/hpke'),
})

export function deriveKey(dek, mediaId, info) {
  if (!(dek instanceof Uint8Array) || dek.length !== 32) throw new MediaError('KEY_UNAVAILABLE', 'Missing media key')
  if (!(mediaId instanceof Uint8Array) || mediaId.length !== 32) throw new MediaError('INVALID', 'Invalid media id')
  return hkdf(nobleSha256, dek, mediaId, info, 32)
}
export const deriveKeys = (dek, mediaId) => ({
  manifest: deriveKey(dek, mediaId, INFO.manifest),
  data: deriveKey(dek, mediaId, INFO.data),
  thumbnail: deriveKey(dek, mediaId, INFO.thumbnail),
})

export function nonceFor(index) {
  if (!Number.isSafeInteger(index) || index < 0) throw new MediaError('INVALID', 'Invalid nonce index')
  const out = new Uint8Array(12)
  const view = new DataView(out.buffer)
  view.setUint32(4, Math.floor(index / 0x100000000), false)
  view.setUint32(8, index >>> 0, false)
  return out
}

export function aadFor(ctx, kind, index, plaintextLen) {
  if (!['data', 'manifest', 'thumbnail'].includes(kind)) throw new MediaError('INVALID', 'Invalid AAD kind')
  if (!Number.isSafeInteger(plaintextLen) || plaintextLen < 0) throw new MediaError('INVALID', 'Invalid plaintext length')
  return cborEncode({
    protocol: 'FreeMedia',
    v: 1,
    mediaId: ctx.mediaId,
    bindingId: ctx.bindingId,
    conversationId: ctx.conversationId,
    authorId: ctx.authorId,
    epoch: ctx.epoch,
    kind,
    index,
    plaintextLen,
  })
}

export function seal(key, nonce, aad, plaintext) {
  if (!(key instanceof Uint8Array) || key.length !== 32) throw new MediaError('KEY_UNAVAILABLE', 'Missing media key')
  if (!(nonce instanceof Uint8Array) || nonce.length !== NONCE_BYTES) throw new MediaError('INVALID', 'Invalid nonce')
  const pt = plaintext instanceof Uint8Array ? plaintext : new Uint8Array(plaintext)
  try {
    const cipher = gcm(key, nonce, aad)
    const out = cipher.encrypt(pt)
    if (out.length !== pt.length + TAG_BYTES) throw Error('unexpected length')
    return out
  } catch (e) {
    if (e instanceof MediaError) throw e
    throw new MediaError('CORRUPT', 'Encryption failed')
  }
}
export function open(key, nonce, aad, ciphertext) {
  if (!(key instanceof Uint8Array) || key.length !== 32) throw new MediaError('KEY_UNAVAILABLE', 'Missing media key')
  if (!(nonce instanceof Uint8Array) || nonce.length !== NONCE_BYTES) throw new MediaError('INVALID', 'Invalid nonce')
  const ct = ciphertext instanceof Uint8Array ? ciphertext : new Uint8Array(ciphertext)
  if (ct.length < TAG_BYTES) throw new MediaError('CORRUPT', 'Ciphertext too short')
  try {
    return gcm(key, nonce, aad).decrypt(ct)
  } catch {
    throw new MediaError('CORRUPT', 'Authenticated decryption failed')
  }
}

/** Encrypt one object under a derived domain key and AAD context. */
export function encryptObject({ key, ctx, kind, index, plaintext }) {
  const pt = plaintext instanceof Uint8Array ? plaintext : new Uint8Array(plaintext)
  return seal(key, nonceFor(index), aadFor(ctx, kind, index, pt.length), pt)
}
export function decryptObject({ key, ctx, kind, index, ciphertext, plaintextLen }) {
  const pt = open(key, nonceFor(index), aadFor(ctx, kind, index, plaintextLen), ciphertext)
  if (pt.length !== plaintextLen) throw new MediaError('CORRUPT', 'Plaintext length mismatch')
  return pt
}
