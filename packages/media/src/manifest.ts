// @ts-nocheck
// Manifest v1 build/validation for FreeMedia (canonical CBOR map).
import { encode as cborEncode, decodeCanonical } from './cbor.ts'
import { MediaError } from './errors.ts'
import {
  KINDS,
  LIMITS,
  MAX_MANIFEST_PLAIN,
  SHARD_CAPACITY,
  refToCbor,
  refFromCbor,
  validateRefShape,
  validateMime,
  validateName,
  validateImageSize,
  sameRef,
  kindCap,
} from './protocol.ts'

export const RS_PROFILE = 'fm-rs-gf256-v1'
const STRIPE_FIELDS = ['k', 'm', 'slots']
const SLOT_FIELDS = ['ref', 'salt']
const MANIFEST_FIELDS = ['fileHash', 'height', 'mediaId', 'mime', 'mode', 'name', 'originalSize', 'rs', 'shardCapacity', 'stripes', 'v', 'width']
const THUMB_FIELDS = ['height', 'mime', 'ref', 'size', 'width']

export function shardStateLen(capacity, mode) {
  return 16 + capacity + (mode === 'private' ? 16 : 0)
}
export function manifestStateLen(plainLen, mode) {
  return plainLen + (mode === 'private' ? 16 : 0)
}
export function thumbnailStateLen(plainLen, mode) {
  return plainLen + (mode === 'private' ? 16 : 0)
}

export function encodeManifest(manifest) {
  return cborEncode(manifestToCbor(manifest))
}
export function manifestToCbor(m) {
  const stripes = m.stripes.map((s) => ({
    k: s.k,
    m: s.m,
    slots: s.slots.map((x) => ({ salt: x.salt, ref: refToCbor(x.ref) })),
  }))
  const out = {
    v: 1,
    mode: m.mode,
    mediaId: m.mediaId,
    originalSize: m.originalSize,
    shardCapacity: m.shardCapacity,
    fileHash: m.fileHash,
    name: m.name,
    mime: m.mime,
    width: m.width,
    height: m.height,
    rs: RS_PROFILE,
    stripes,
  }
  if (m.thumbnail) {
    out.thumbnail = {
      ref: refToCbor(m.thumbnail.ref),
      mime: m.thumbnail.mime,
      width: m.thumbnail.width,
      height: m.thumbnail.height,
      size: m.thumbnail.size,
    }
  }
  return out
}

export function parseManifest(bytes) {
  if (!(bytes instanceof Uint8Array)) throw new MediaError('INVALID', 'Manifest is not bytes')
  if (!bytes.length || bytes.length > MAX_MANIFEST_PLAIN) throw new MediaError('TOO_LARGE', 'Manifest exceeds limit')
  const obj = decodeCanonical(bytes)
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new MediaError('INVALID', 'Invalid manifest')
  const keys = Object.keys(obj)
  const allowed = obj.thumbnail ? [...MANIFEST_FIELDS, 'thumbnail'] : [...MANIFEST_FIELDS]
  if (keys.length !== allowed.length || !allowed.every((k) => Object.hasOwn(obj, k)))
    throw new MediaError('INVALID', 'Unexpected manifest fields')
  return validateManifestObject(obj)
}

function validateThumbnail(t, mode) {
  if (!t || typeof t !== 'object' || Array.isArray(t)) throw new MediaError('INVALID', 'Invalid thumbnail entry')
  const keys = Object.keys(t)
  if (keys.length !== THUMB_FIELDS.length || !THUMB_FIELDS.every((k) => Object.hasOwn(t, k)))
    throw new MediaError('INVALID', 'Unexpected thumbnail fields')
  if (!/^image\/(png|jpeg|webp)$/.test(t.mime)) throw new MediaError('UNSUPPORTED', 'Unsupported thumbnail type')
  if (!Number.isSafeInteger(t.width) || !Number.isSafeInteger(t.height) || t.width <= 0 || t.height <= 0)
    throw new MediaError('INVALID', 'Invalid thumbnail dimensions')
  if (t.width > LIMITS.thumbnailEdge || t.height > LIMITS.thumbnailEdge || t.width * t.height > LIMITS.maxPixels)
    throw new MediaError('TOO_LARGE', 'Thumbnail dimensions exceed limits')
  if (!Number.isSafeInteger(t.size) || t.size <= 0 || t.size > LIMITS.thumbnailBytes)
    throw new MediaError('INVALID', 'Invalid thumbnail size')
  const ref = refFromCbor(t.ref)
  if (ref.kind !== KINDS.thumbnail) throw new MediaError('INVALID', 'Thumbnail ref kind mismatch')
  if (ref.len !== thumbnailStateLen(t.size, mode)) throw new MediaError('INVALID', 'Thumbnail length mismatch')
  if (ref.len > kindCap(KINDS.thumbnail)) throw new MediaError('TOO_LARGE', 'Thumbnail object too large')
  return { ref, mime: t.mime, width: t.width, height: t.height, size: t.size }
}

function validateManifestObject(obj) {
  if (obj.v !== 1) throw new MediaError('UNSUPPORTED', 'Unsupported manifest version')
  if (!['public', 'private'].includes(obj.mode)) throw new MediaError('INVALID', 'Invalid manifest mode')
  if (!(obj.mediaId instanceof Uint8Array) || obj.mediaId.length !== 32) throw new MediaError('INVALID', 'Invalid media id')
  if (!Number.isSafeInteger(obj.originalSize) || obj.originalSize <= 0 || obj.originalSize > LIMITS.fileBytes)
    throw new MediaError('TOO_LARGE', 'File size exceeds policy limit')
  const capacity = obj.shardCapacity
  if (!SHARD_CAPACITY.includes(capacity)) throw new MediaError('INVALID', 'Unsupported shard capacity')
  if (!(obj.fileHash instanceof Uint8Array) || obj.fileHash.length !== 32) throw new MediaError('INVALID', 'Invalid file hash')
  validateName(obj.name)
  validateMime(obj.mime)
  const { width, height } = validateImageSize(obj.width, obj.height)
  if (obj.rs !== RS_PROFILE) throw new MediaError('UNSUPPORTED', 'Unsupported erasure profile')
  if (!Array.isArray(obj.stripes) || !obj.stripes.length) throw new MediaError('INVALID', 'Manifest has no stripes')

  const totalData = Math.ceil(obj.originalSize / capacity)
  if (totalData < 1 || totalData > LIMITS.maxDataShards) throw new MediaError('INVALID', 'Invalid data shard count')
  const expectedStripes = Math.ceil(totalData / LIMITS.maxStripeData)
  if (obj.stripes.length !== expectedStripes) throw new MediaError('INVALID', 'Wrong stripe count')
  const seenKeys = new Set()
  const seenSalts = new Set()
  let totalObjects = 0
  let remaining = totalData
  const stripes = []
  for (const s of obj.stripes) {
    if (!s || typeof s !== 'object' || Array.isArray(s)) throw new MediaError('INVALID', 'Invalid stripe')
    const sk = Object.keys(s)
    if (sk.length !== STRIPE_FIELDS.length || !STRIPE_FIELDS.every((k) => Object.hasOwn(s, k)))
      throw new MediaError('INVALID', 'Unexpected stripe fields')
    const expectedK = Math.min(LIMITS.maxStripeData, remaining)
    const expectedM = Math.min(LIMITS.maxStripeParity, expectedK)
    if (s.k !== expectedK || s.m !== expectedM) throw new MediaError('INVALID', 'Invalid stripe shape')
    if (!Array.isArray(s.slots) || s.slots.length !== s.k + s.m) throw new MediaError('INVALID', 'Wrong slot count')
    const slots = []
    for (const slot of s.slots) {
      if (!slot || typeof slot !== 'object' || Array.isArray(slot)) throw new MediaError('INVALID', 'Invalid slot')
      const k = Object.keys(slot)
      if (k.length !== SLOT_FIELDS.length || !SLOT_FIELDS.every((f) => Object.hasOwn(slot, f)))
        throw new MediaError('INVALID', 'Unexpected slot fields')
      if (!(slot.salt instanceof Uint8Array) || slot.salt.length !== 16) throw new MediaError('INVALID', 'Invalid salt')
      const ref = refFromCbor(slot.ref)
      if (ref.kind !== KINDS.shard) throw new MediaError('INVALID', 'Shard ref kind mismatch')
      if (ref.len !== shardStateLen(capacity, obj.mode)) throw new MediaError('INVALID', 'Shard length mismatch')
      const keyHex = [...ref.key].map((b) => b.toString(16).padStart(2, '0')).join('')
      if (seenKeys.has(keyHex)) throw new MediaError('INVALID', 'Duplicate object reference in manifest')
      seenKeys.add(keyHex)
      const saltHex = [...slot.salt].map((b) => b.toString(16).padStart(2, '0')).join('')
      if (seenSalts.has(saltHex)) throw new MediaError('INVALID', 'Duplicate salt in manifest')
      seenSalts.add(saltHex)
      slots.push({ salt: slot.salt, ref })
    }
    totalObjects += s.k + s.m
    stripes.push({ k: s.k, m: s.m, slots })
    remaining -= expectedK
  }
  if (remaining !== 0) throw new MediaError('INVALID', 'Stripe data count mismatch')
  if (totalObjects > LIMITS.maxShardObjects) throw new MediaError('TOO_LARGE', 'Too many shard objects')
  const out = {
    v: 1,
    mode: obj.mode,
    mediaId: obj.mediaId,
    originalSize: obj.originalSize,
    shardCapacity: capacity,
    fileHash: obj.fileHash,
    name: obj.name,
    mime: obj.mime,
    width,
    height,
    rs: RS_PROFILE,
    stripes,
  }
  if (obj.thumbnail !== undefined) out.thumbnail = validateThumbnail(obj.thumbnail, obj.mode)
  // Re-encode must match decoded bytes exactly (checked by caller via decodeCanonical).
  return out
}

/** Validate manifest consistency with a descriptor and expected context. */
export function checkManifest(manifest, descriptor, context = {}) {
  if (manifest.mode !== descriptor.mode) throw new MediaError('INVALID', 'Manifest/descriptor mode mismatch')
  if (!sameBytes(manifest.mediaId, descriptor.mediaId)) throw new MediaError('INVALID', 'Manifest/descriptor media id mismatch')
  const expectedProfile = manifest.mode === 'private' ? 'fm-aesgcm-v1' : 'fm-public-v1'
  if (descriptor.profile !== expectedProfile) throw new MediaError('INVALID', 'Descriptor profile mismatch')
  if (context.mode && context.mode !== manifest.mode) throw new MediaError('INVALID', 'Unexpected media mode')
  if (descriptor.manifest.kind !== KINDS.manifest) throw new MediaError('INVALID', 'Descriptor manifest ref kind mismatch')
  return true
}
const sameBytes = (a, b) => a.length === b.length && a.every((x, i) => x === b[i])
