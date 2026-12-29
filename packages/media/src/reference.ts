// @ts-nocheck
// River-visible media reference: a small versioned JSON object carrying a
// canonical CBOR descriptor as base64url. No file bytes or data URLs.
import { MediaError } from './errors.ts'
import { b64uDecode, b64uEncode, MAX_REFERENCE_BYTES, validateDescriptor } from './protocol.ts'
import { encodeDescriptor, decodeDescriptor } from './protocol.ts'

export function encodeReference(descriptor) {
  const desc = validateDescriptor(descriptor)
  const record = {
    kind: 'media',
    v: 1,
    binding: b64uEncode(desc.bindingId),
    descriptor: b64uEncode(encodeDescriptor(desc)),
  }
  const size = new TextEncoder().encode(JSON.stringify(record)).length
  if (size > MAX_REFERENCE_BYTES) throw new MediaError('TOO_LARGE', 'Media reference exceeds record budget')
  return record
}

export function decodeReference(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) throw new MediaError('INVALID', 'Invalid media reference')
  const keys = Object.keys(record)
  if (keys.length !== 4 || !['binding', 'descriptor', 'kind', 'v'].every((k) => Object.hasOwn(record, k)))
    throw new MediaError('INVALID', 'Unexpected media reference fields')
  if (record.kind !== 'media' || record.v !== 1) throw new MediaError('UNSUPPORTED', 'Unsupported media reference version')
  const raw = new TextEncoder().encode(JSON.stringify(record)).length
  if (raw > MAX_REFERENCE_BYTES) throw new MediaError('TOO_LARGE', 'Media reference exceeds record budget')
  const descBytes = b64uDecode(record.descriptor)
  const desc = decodeDescriptor(descBytes)
  const binding = b64uDecode(record.binding)
  if (binding.length !== 32 || !binding.every((b, i) => b === desc.bindingId[i]))
    throw new MediaError('INVALID', 'Media binding mismatch')
  return desc
}

/** Verify descriptor context against the signed River message context. */
export function checkDescriptorContext(desc, ctx) {
  if (!ctx) throw new MediaError('UNAUTHENTICATED', 'Missing conversation context')
  const eqBytes = (a, b) => a && b && a.length === b.length && a.every((x, i) => x === b[i])
  const enc = (v) => (v instanceof Uint8Array ? v : new TextEncoder().encode(String(v ?? '')))
  if (ctx.conversationId != null && !eqBytes(desc.conversationId, enc(ctx.conversationId)))
    throw new MediaError('UNAUTHENTICATED', 'Attachment belongs to another conversation')
  if (ctx.authorId != null && !eqBytes(desc.authorId, enc(ctx.authorId)))
    throw new MediaError('UNAUTHENTICATED', 'Attachment author mismatch')
  if (ctx.epoch != null && desc.epoch !== ctx.epoch) throw new MediaError('UNAUTHENTICATED', 'Attachment epoch mismatch')
  if (ctx.mode != null && desc.mode !== ctx.mode) throw new MediaError('UNAUTHENTICATED', 'Attachment privacy mode mismatch')
  return true
}
