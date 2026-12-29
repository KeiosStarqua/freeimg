// @ts-nocheck
// Prepare step: validates input, chunks, erasure-encodes, encrypts (private)
// and produces exact immutable object states plus descriptor/reference.
import { MediaError } from './errors.ts'
import {
  KINDS,
  LIMITS,
  SHARD_CAPACITY,
  chooseShardCapacity,
  makeObject,
  validateMime,
  validateName,
  validateImageSize,
  validateDescriptor,
  encodeDescriptor,
  b64uEncode,
  sameRef,
  concatBytes,
  bytesToHex,
} from './protocol.ts'
import { sha256, random, deriveKeys, encryptObject } from './crypto.ts'
import { encodeParity } from './rs.ts'
import { encodeManifest, parseManifest, RS_PROFILE, manifestStateLen, thumbnailStateLen } from './manifest.ts'

const text = new TextEncoder()
const bytesOf = (v, name) => {
  if (v instanceof Uint8Array) return v
  if (typeof v === 'string') return text.encode(v)
  throw new MediaError('INVALID', 'Invalid ' + name)
}

export function validateThumbInput(t) {
  if (!t) return null
  if (!(t.bytes instanceof Uint8Array)) throw new MediaError('INVALID', 'Invalid thumbnail bytes')
  if (!t.bytes.length || t.bytes.length > LIMITS.thumbnailBytes) throw new MediaError('TOO_LARGE', 'Thumbnail exceeds limit')
  if (!/^image\/(png|jpeg|webp)$/.test(t.mime || '')) throw new MediaError('UNSUPPORTED', 'Unsupported thumbnail type')
  const { width, height } = validateImageSize(t.width, t.height)
  if (width == null || width > LIMITS.thumbnailEdge || height > LIMITS.thumbnailEdge)
    throw new MediaError('TOO_LARGE', 'Thumbnail dimensions exceed limit')
  return { bytes: t.bytes, mime: t.mime, width, height }
}

export function preparePlan(file, options = {}) {
  if (!file || typeof file !== 'object') throw new MediaError('INVALID', 'Missing file')
  const bytes = file.bytes instanceof Uint8Array ? file.bytes : new Uint8Array(file.bytes || [])
  if (!bytes.length) throw new MediaError('INVALID', 'Empty file is not allowed')
  const mime = validateMime(file.mime)
  const name = validateName(file.name)
  const isImage = mime.startsWith('image/')
  const maxBytes = Math.min(
    isImage ? LIMITS.imageBytes : LIMITS.fileBytes,
    options.maxBytes && Number.isSafeInteger(options.maxBytes) ? options.maxBytes : Infinity,
  )
  if (bytes.length > maxBytes) throw new MediaError('TOO_LARGE', 'File exceeds size limit')
  const width = file.width === undefined ? null : file.width
  const height = file.height === undefined ? null : file.height
  const dims = validateImageSize(width, height)
  if (isImage && (dims.width == null || dims.height == null)) {
    // Dimensions are optional in prepare; present them when known to enforce pixel caps.
  }
  const mode = options.mode
  if (!['public', 'private'].includes(mode)) throw new MediaError('INVALID', 'Invalid media mode')
  const conversationId = bytesOf(options.conversationId, 'conversationId')
  const authorId = bytesOf(options.authorId, 'authorId')
  if (!conversationId.length || !authorId.length) throw new MediaError('INVALID', 'Missing conversation context')
  if (!Number.isSafeInteger(options.epoch) || options.epoch < 0) throw new MediaError('INVALID', 'Missing epoch')
  const rnd = options.random || random
  const mediaId = options.mediaId || rnd(32)
  const bindingId = options.bindingId || rnd(32)
  if (mediaId.length !== 32 || bindingId.length !== 32) throw new MediaError('INVALID', 'Invalid media/binding id')
  let dek
  if (mode === 'private') {
    dek = options.dek || rnd(32)
    if (dek.length !== 32) throw new MediaError('INVALID', 'Invalid media key')
  } else if (options.dek !== undefined) {
    throw new MediaError('INVALID', 'Public media cannot carry a key')
  }
  const capacity = chooseShardCapacity(bytes.length)
  const dataShards = Math.ceil(bytes.length / capacity)
  if (dataShards > LIMITS.maxDataShards) throw new MediaError('TOO_LARGE', 'Too many data shards')
  const keys = mode === 'private' ? deriveKeys(dek, mediaId) : null
  const ctx = { mediaId, bindingId, conversationId, authorId, epoch: options.epoch }
  const thumbnail = validateThumbInput(file.thumbnail)
  if (thumbnail && thumbnail.bytes.length > LIMITS.thumbnailBytes) throw new MediaError('TOO_LARGE', 'Thumbnail too large')

  const objects = []
  const stripes = []
  const seenSalts = new Set()
  const newSalt = () => {
    for (let i = 0; i < 8; i++) {
      const salt = rnd(16)
      const hex = bytesToHex(salt)
      if (!seenSalts.has(hex)) {
        seenSalts.add(hex)
        return salt
      }
    }
    throw new MediaError('INVALID', 'Could not allocate unique salt')
  }
  const padded = new Uint8Array(capacity)
  let shardIndex = 0
  let stripeIndex = 0
  while (shardIndex < dataShards) {
    const k = Math.min(LIMITS.maxStripeData, dataShards - shardIndex)
    const m = Math.min(LIMITS.maxStripeParity, k)
    const dataPayloads = []
    for (let s = 0; s < k; s++) {
      const global = shardIndex + s
      const start = global * capacity
      padded.fill(0)
      const chunk = bytes.subarray(start, Math.min(bytes.length, start + capacity))
      padded.set(chunk, 0)
      let payload
      if (mode === 'private') {
        payload = encryptObject({ key: keys.data, ctx, kind: 'data', index: global, plaintext: padded })
        if (payload.length !== capacity + 16) throw new MediaError('INVALID', 'Unexpected encrypted shard length')
      } else {
        payload = Uint8Array.from(padded)
      }
      dataPayloads.push(payload)
    }
    const parity = encodeParity(dataPayloads, m)
    const encoded = [...dataPayloads, ...parity]
    const slots = []
    for (let idx = 0; idx < encoded.length; idx++) {
      const salt = newSalt()
      const state = concatBytes(salt, encoded[idx])
      const obj = makeObject(KINDS.shard, state)
      slots.push({ salt, ref: obj.ref })
      objects.push({ role: 'shard', stripe: stripeIndex, slot: idx, ...obj })
    }
    stripes.push({ k, m, slots })
    shardIndex += k
    stripeIndex++
  }

  let thumbEntry
  if (thumbnail) {
    let state = thumbnail.bytes
    if (mode === 'private') {
      state = encryptObject({
        key: keys.thumbnail,
        ctx,
        kind: 'thumbnail',
        index: 0,
        plaintext: thumbnail.bytes,
      })
      if (state.length !== thumbnailStateLen(thumbnail.bytes.length, mode))
        throw new MediaError('INVALID', 'Unexpected thumbnail state length')
    }
    const obj = makeObject(KINDS.thumbnail, state)
    if (obj.ref.len > LIMITS.thumbnailBytes + 16) throw new MediaError('TOO_LARGE', 'Thumbnail object too large')
    thumbEntry = {
      ref: obj.ref,
      mime: thumbnail.mime,
      width: thumbnail.width,
      height: thumbnail.height,
      size: thumbnail.bytes.length,
    }
    objects.push({ role: 'thumbnail', ...obj })
  }

  const manifest = {
    v: 1,
    mode,
    mediaId,
    originalSize: bytes.length,
    shardCapacity: capacity,
    fileHash: sha256(bytes),
    name,
    mime,
    width: dims.width,
    height: dims.height,
    rs: RS_PROFILE,
    stripes,
    ...(thumbEntry ? { thumbnail: thumbEntry } : {}),
  }
  const plainManifest = encodeManifest(manifest)
  if (plainManifest.length > 256 * 1024) throw new MediaError('TOO_LARGE', 'Manifest too large')
  // Re-parse to assert canonical validity before publishing.
  parseManifest(plainManifest)
  let manifestState = plainManifest
  if (mode === 'private') {
    manifestState = encryptObject({ key: keys.manifest, ctx, kind: 'manifest', index: 0, plaintext: plainManifest })
    if (manifestState.length !== manifestStateLen(plainManifest.length, mode)) throw new MediaError('INVALID', 'Unexpected manifest state length')
  }
  const manifestObj = makeObject(KINDS.manifest, manifestState)
  objects.push({ role: 'manifest', ...manifestObj })

  const descriptor = validateDescriptor({
    v: 1,
    mode,
    mediaId,
    bindingId,
    conversationId,
    authorId,
    epoch: options.epoch,
    manifest: manifestObj.ref,
    profile: mode === 'private' ? 'fm-aesgcm-v1' : 'fm-public-v1',
    ...(mode === 'private' ? { dek } : {}),
  })
  const descriptorBytes = encodeDescriptor(descriptor)
  return {
    mode,
    descriptor,
    descriptorBytes,
    mediaId,
    bindingId,
    manifest,
    manifestPlainLen: plainManifest.length,
    fileHash: manifest.fileHash,
    originalSize: bytes.length,
    objects,
    jobId: b64uEncode(bindingId),
  }
}

export { sameRef, b64uEncode }
