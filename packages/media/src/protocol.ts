// @ts-nocheck
// FreeMedia v1 wire protocol: limits, immutable object parameters and refs.
import { blake3 } from '@noble/hashes/blake3.js'
import { MediaError } from './errors.ts'
import { sha256 } from './crypto.ts'
import { encode as cborEncode, decodeCanonical } from './cbor.ts'

export const MAGIC = Uint8Array.of(0x46, 0x4d, 0x4f, 0x42) // "FMOB"
export const PROTOCOL_VERSION = 1
export const KINDS = Object.freeze({ shard: 1, manifest: 2, thumbnail: 3, envelope: 4 })
export const KIND_NAMES = Object.freeze({ 1: 'shard', 2: 'manifest', 3: 'thumbnail', 4: 'envelope' })
export const WASM_CODE_HASH_HEX = '0ec077312ec9305646932a55485299c5b26efa7c966ff2d29779eacd6d276f7b'
export const WASM_CODE_HASH = hexToBytes(WASM_CODE_HASH_HEX)
export const PARAMS_LEN = 42
export const MAX_STATE = Object.freeze({
  1: 1_048_576,
  2: 256 * 1024 + 16,
  3: 32 * 1024 + 16,
  4: 512 * 1024,
})
export const MAX_SHARD_STATE = 16 + 512 * 1024 + 16
export const MAX_THUMBNAIL_PLAIN = 32 * 1024
export const MAX_MANIFEST_PLAIN = 256 * 1024
export const MAX_ENVELOPE = 512 * 1024
export const MAX_REFERENCE_BYTES = 4096
export const LIMITS = Object.freeze({
  imageBytes: 20 * 1024 * 1024,
  fileBytes: 100 * 1024 * 1024,
  dataShardCapacityChoices: [32 * 1024, 128 * 1024, 512 * 1024],
  maxDataShards: 200,
  maxShardObjects: 250,
  maxStripeData: 8,
  maxStripeParity: 2,
  maxSaltCopies: 1,
  thumbnailBytes: 32 * 1024,
  thumbnailEdge: 512,
  maxPixels: 40_000_000,
  maxEdge: 16384,
  maxFilenameBytes: 255,
  maxEnvelopes: 256,
  activeTransfers: 2,
  maxPrepTasks: 3,
  cacheBytes: 512 * 1024 * 1024,
  probeDailyBytes: 50 * 1024 * 1024,
  repairDailyBytes: 100 * 1024 * 1024,
  senderRetentionDays: 30,
  custodianRetentionDays: 30,
  custodianQuotaBytes: 2 * 1024 * 1024 * 1024,
  requestTimeoutMs: 30_000,
})
export const SHARD_CAPACITY = LIMITS.dataShardCapacityChoices
export const MIME_ALLOW = [
  /^image\/(png|jpeg|gif|webp)$/,
  /^audio\/(webm|ogg|mpeg|mp4)$/,
  /^video\/(mp4|webm)$/,
  /^application\/(pdf|octet-stream|zip)$/,
  /^text\/plain$/,
]
export const ACTIVE_MIME = /^(image\/svg|text\/html|application\/javascript|text\/javascript|application\/xhtml)/

export function hexToBytes(hex) {
  if (typeof hex !== 'string' || hex.length % 2 || !/^[0-9a-fA-F]*$/.test(hex))
    throw new MediaError('INVALID', 'Invalid hex')
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return out
}
export function bytesToHex(bytes) {
  let s = ''
  for (const b of bytes) s += b.toString(16).padStart(2, '0')
  return s
}
const B64A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
export function b64uEncode(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input)
  let out = ''
  let i = 0
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2]
    out += B64A[n >> 18] + B64A[(n >> 12) & 63] + B64A[(n >> 6) & 63] + B64A[n & 63]
  }
  const rem = bytes.length - i
  if (rem === 1) {
    const n = bytes[i] << 16
    out += B64A[n >> 18] + B64A[(n >> 12) & 63]
  } else if (rem === 2) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8)
    out += B64A[n >> 18] + B64A[(n >> 12) & 63] + B64A[(n >> 6) & 63]
  }
  return out
}
export function b64uDecode(text) {
  if (typeof text !== 'string' || /[^A-Za-z0-9_-]/.test(text) || text.length % 4 === 1)
    throw new MediaError('INVALID', 'Invalid base64url')
  const out = []
  let buffer = 0
  let bits = 0
  for (const ch of text) {
    const v = B64A.indexOf(ch)
    if (v < 0) throw new MediaError('INVALID', 'Invalid base64url')
    buffer = (buffer << 6) | v
    bits += 6
    if (bits >= 8) {
      bits -= 8
      out.push((buffer >> bits) & 0xff)
    }
  }
  // Canonical: leftover bits must be zero.
  if (bits && (buffer & ((1 << bits) - 1)) !== 0) throw new MediaError('INVALID', 'Non-canonical base64url')
  return Uint8Array.from(out)
}

const eqBytes = (a, b) => a instanceof Uint8Array && b instanceof Uint8Array && a.length === b.length && a.every((x, i) => x === b[i])

export function concatBytes(...parts) {
  let n = 0
  for (const p of parts) n += p.length
  const out = new Uint8Array(n)
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

export function kindCap(kind) {
  const cap = MAX_STATE[kind]
  if (!cap) throw new MediaError('INVALID', 'Unknown object kind')
  return cap
}

export function encodeParams(kind, state) {
  const cap = kindCap(kind)
  const bytes = state instanceof Uint8Array ? state : new Uint8Array(state)
  if (!bytes.length || bytes.length > cap) throw new MediaError('TOO_LARGE', 'Object exceeds kind limit')
  const out = new Uint8Array(PARAMS_LEN)
  out.set(MAGIC, 0)
  out[4] = PROTOCOL_VERSION
  out[5] = kind
  new DataView(out.buffer).setUint32(6, bytes.length, false)
  out.set(sha256(bytes), 10)
  return out
}
export function decodeParams(raw) {
  const b = raw instanceof Uint8Array ? raw : new Uint8Array(raw)
  if (b.length !== PARAMS_LEN || b[0] !== 0x46 || b[1] !== 0x4d || b[2] !== 0x4f || b[3] !== 0x42 || b[4] !== PROTOCOL_VERSION)
    throw new MediaError('INVALID', 'Invalid object parameters')
  const kind = b[5]
  const cap = MAX_STATE[kind]
  if (!cap) throw new MediaError('INVALID', 'Unknown object kind')
  const len = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(6, false)
  if (!len || len > cap) throw new MediaError('INVALID', 'Invalid object length')
  return { kind, len, hash: Uint8Array.from(b.subarray(10, 42)) }
}

/** Freenet contract key for an immutable object: blake3(wasmHash || params). */
export function deriveObjectKey(params, code = WASM_CODE_HASH) {
  return blake3(concatBytes(code, params))
}

/** Build an ObjectRef and params for one immutable object state. */
export function makeObject(kind, state, code = WASM_CODE_HASH) {
  const bytes = state instanceof Uint8Array ? state : new Uint8Array(state)
  const params = encodeParams(kind, bytes)
  const ref = {
    code: Uint8Array.from(code),
    key: deriveObjectKey(params, code),
    kind,
    len: bytes.length,
    hash: sha256(bytes),
  }
  return { ref, params, state: bytes }
}

export function validateRefShape(ref) {
  if (!ref || typeof ref !== 'object' || Array.isArray(ref)) throw new MediaError('INVALID', 'Invalid object ref')
  const code = ref.code instanceof Uint8Array ? ref.code : Uint8Array.from(ref.code || [])
  const key = ref.key instanceof Uint8Array ? ref.key : Uint8Array.from(ref.key || [])
  const hash = ref.hash instanceof Uint8Array ? ref.hash : Uint8Array.from(ref.hash || [])
  const kind = ref.kind
  const len = ref.len
  if (code.length !== 32 || key.length !== 32 || hash.length !== 32) throw new MediaError('INVALID', 'Invalid object ref bytes')
  if (!Number.isInteger(kind) || !MAX_STATE[kind] || !Number.isSafeInteger(len) || len <= 0 || len > MAX_STATE[kind])
    throw new MediaError('INVALID', 'Invalid object ref kind/length')
  return { code, key, kind, len, hash }
}

/** Strictly verify that `state` is the exact object committed by `ref`. */
export function verifyObjectState(ref, state, allowedCode = WASM_CODE_HASH) {
  const r = validateRefShape(ref)
  const bytes = state instanceof Uint8Array ? state : new Uint8Array(state)
  if (!eqBytes(r.code, allowedCode)) throw new MediaError('UNSUPPORTED', 'Unapproved object code hash')
  if (bytes.length !== r.len) throw new MediaError('CORRUPT', 'Object length mismatch')
  if (!eqBytes(sha256(bytes), r.hash)) throw new MediaError('CORRUPT', 'Object hash mismatch')
  const params = encodeParams(r.kind, bytes)
  if (!eqBytes(deriveObjectKey(params, r.code), r.key)) throw new MediaError('CORRUPT', 'Object key mismatch')
  return params
}

export function refToCbor(ref) {
  const r = validateRefShape(ref)
  return { code: r.code, key: r.key, kind: r.kind, len: r.len, hash: r.hash }
}
export function refFromCbor(obj, code = WASM_CODE_HASH) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new MediaError('INVALID', 'Invalid object ref')
  const keys = Object.keys(obj).sort()
  if (keys.join(',') !== 'code,hash,key,kind,len') throw new MediaError('INVALID', 'Unexpected object ref fields')
  const ref = validateRefShape({ ...obj, code: obj.code ?? code })
  if (!eqBytes(ref.code, code)) throw new MediaError('UNSUPPORTED', 'Unexpected object code')
  return ref
}
export const sameRef = (a, b) => {
  try {
    const x = validateRefShape(a)
    const y = validateRefShape(b)
    return x.kind === y.kind && x.len === y.len && eqBytes(x.code, y.code) && eqBytes(x.key, y.key) && eqBytes(x.hash, y.hash)
  } catch {
    return false
  }
}
export const refKey = (ref) => b64uEncode(validateRefShape(ref).key)

export function validateMime(mime) {
  if (typeof mime !== 'string' || mime.length > 100 || ACTIVE_MIME.test(mime)) throw new MediaError('UNSUPPORTED', 'Unsupported attachment type')
  if (!MIME_ALLOW.some((r) => r.test(mime))) throw new MediaError('UNSUPPORTED', 'Unsupported attachment type')
  return mime
}
export function validateName(name) {
  if (typeof name !== 'string') throw new MediaError('INVALID', 'Invalid filename')
  if (!name || /[\u0000-\u001f\u007f]/.test(name) || name.length > 255) throw new MediaError('INVALID', 'Invalid filename')
  const bytes = new TextEncoder().encode(name).length
  if (bytes > LIMITS.maxFilenameBytes) throw new MediaError('INVALID', 'Filename too long')
  return name
}
export function validateImageSize(width, height) {
  if (width == null && height == null) return { width: null, height: null }
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0)
    throw new MediaError('INVALID', 'Invalid image dimensions')
  if (width > LIMITS.maxEdge || height > LIMITS.maxEdge || width * height > LIMITS.maxPixels)
    throw new MediaError('TOO_LARGE', 'Image dimensions exceed limits')
  return { width, height }
}

export function chooseShardCapacity(size) {
  if (!Number.isSafeInteger(size) || size <= 0) throw new MediaError('INVALID', 'Empty file')
  for (const cap of SHARD_CAPACITY) if (Math.ceil(size / cap) <= LIMITS.maxStripeData) return cap
  return SHARD_CAPACITY.at(-1)
}

/** Descriptor v1 canonical validation. */
export function validateDescriptor(desc) {
  if (!desc || typeof desc !== 'object' || Array.isArray(desc)) throw new MediaError('INVALID', 'Invalid media descriptor')
  const allowed = ['v', 'mode', 'mediaId', 'bindingId', 'conversationId', 'authorId', 'epoch', 'manifest', 'profile', 'dek']
  for (const k of Object.keys(desc)) if (!allowed.includes(k)) throw new MediaError('INVALID', 'Unexpected descriptor field')
  if (desc.v !== 1) throw new MediaError('UNSUPPORTED', 'Unsupported descriptor version')
  if (!['public', 'private'].includes(desc.mode)) throw new MediaError('INVALID', 'Invalid descriptor mode')
  const b = (v, n) => {
    if (!(v instanceof Uint8Array) || (n && v.length !== n)) throw new MediaError('INVALID', 'Invalid descriptor bytes')
    return v
  }
  const mediaId = b(desc.mediaId, 32)
  const bindingId = b(desc.bindingId, 32)
  const conversationId = b(desc.conversationId)
  const authorId = b(desc.authorId)
  if (!conversationId.length || conversationId.length > 256 || !authorId.length || authorId.length > 256)
    throw new MediaError('INVALID', 'Invalid conversation or author id')
  if (!Number.isSafeInteger(desc.epoch) || desc.epoch < 0) throw new MediaError('INVALID', 'Invalid epoch')
  const manifest = validateRefShape(desc.manifest)
  if (manifest.kind !== KINDS.manifest) throw new MediaError('INVALID', 'Descriptor manifest kind mismatch')
  const profile = desc.profile
  if (desc.mode === 'public') {
    if (profile !== 'fm-public-v1' || desc.dek !== undefined) throw new MediaError('INVALID', 'Public descriptor cannot carry a key')
  } else {
    if (profile !== 'fm-aesgcm-v1' || !(desc.dek instanceof Uint8Array) || desc.dek.length !== 32)
      throw new MediaError('INVALID', 'Private descriptor requires a 32-byte key')
  }
  return {
    v: 1,
    mode: desc.mode,
    mediaId,
    bindingId,
    conversationId,
    authorId,
    epoch: desc.epoch,
    manifest,
    profile,
    ...(desc.mode === 'private' ? { dek: desc.dek } : {}),
  }
}

export function encodeDescriptor(desc) {
  const d = validateDescriptor(desc)
  return cborEncode({
    v: d.v,
    mode: d.mode,
    mediaId: d.mediaId,
    bindingId: d.bindingId,
    conversationId: d.conversationId,
    authorId: d.authorId,
    epoch: d.epoch,
    manifest: refToCbor(d.manifest),
    profile: d.profile,
    ...(d.mode === 'private' ? { dek: d.dek } : {}),
  })
}
export function decodeDescriptor(bytes) {
  const obj = decodeCanonical(bytes)
  const keys = Object.keys(obj).sort()
  const base = ['authorId', 'bindingId', 'conversationId', 'epoch', 'manifest', 'mediaId', 'mode', 'profile', 'v']
  const expected = obj.mode === 'private' ? [...base, 'dek'].sort() : base
  if (keys.join(',') !== expected.join(',')) throw new MediaError('INVALID', 'Unexpected descriptor fields')
  return validateDescriptor({ ...obj, manifest: refFromCbor(obj.manifest) })
}
