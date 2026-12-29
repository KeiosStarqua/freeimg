// @ts-nocheck
// Optional user-owned custodian: stores opaque exact object bytes (no content
// keys), accepts signed offers, issues signed custody receipts (claims, not
// proofs of retrievability), enforces quota/TTL and can repair original keys.
import { ed25519 } from '@noble/curves/ed25519.js'
import { randomBytes } from '@noble/hashes/utils.js'
import { MediaError } from './errors.ts'
import {
  b64uEncode,
  b64uDecode,
  bytesToHex,
  validateRefShape,
  verifyObjectState,
  encodeParams,
  refKey,
  WASM_CODE_HASH,
  KINDS,
} from './protocol.ts'
import { FreeMedia } from './media.ts'
import { MemoryStore } from './store.ts'

const textEnc = new TextEncoder()
const textDec = new TextDecoder('utf-8', { fatal: true })
const keyFromArgs = (k) => (k instanceof Uint8Array ? k : typeof k === 'string' ? b64uDecode(k) : null)
const refJson = (r) => ({ code: b64uEncode(r.code), key: b64uEncode(r.key), kind: r.kind, len: r.len, hash: b64uEncode(r.hash) })
const refFromJson = (o) => {
  if (!o || typeof o !== 'object' || typeof o.code !== 'string' || typeof o.key !== 'string' || typeof o.hash !== 'string')
    throw new MediaError('INVALID', 'Invalid catalog/offer ref')
  return validateRefShape({
    code: b64uDecode(o.code),
    key: b64uDecode(o.key),
    kind: o.kind,
    len: o.len,
    hash: b64uDecode(o.hash),
  })
}
const canonical = (value) => {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']'
  const keys = Object.keys(value).sort()
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}'
}

export function offerSigningBytes(offer) {
  const { sig: _sig, ...body } = offer
  return textEnc.encode(canonical(body))
}

export function signOffer(seed, offer) {
  const sk = keyFromArgs(seed)
  if (!sk || sk.length !== 32) throw new MediaError('INVALID', 'Invalid signer seed')
  const { sig: _sig, ...body } = offer
  const clean = { ...body, from: b64uEncode(ed25519.getPublicKey(sk)) }
  const sig = ed25519.sign(offerSigningBytes(clean), sk)
  return { ...clean, sig: b64uEncode(sig) }
}

export function verifyOffer(offer) {
  if (!offer || typeof offer !== 'object' || typeof offer.sig !== 'string') throw new MediaError('UNAUTHENTICATED', 'Unsigned offer')
  if (offer.v !== 1) throw new MediaError('UNSUPPORTED', 'Unsupported offer version')
  if (typeof offer.id !== 'string' || !/^[A-Za-z0-9_-]{8,128}$/.test(offer.id)) throw new MediaError('INVALID', 'Invalid offer id')
  if (typeof offer.from !== 'string' || offer.from.length !== 43) throw new MediaError('INVALID', 'Invalid offer sender')
  if (!Number.isSafeInteger(offer.createdAt) || !Number.isSafeInteger(offer.expiresAt) || offer.expiresAt <= offer.createdAt)
    throw new MediaError('INVALID', 'Invalid offer times')
  if (!Number.isSafeInteger(offer.maxBytes) || offer.maxBytes <= 0 || offer.maxBytes > 1024 * 1024 * 1024 * 1024)
    throw new MediaError('INVALID', 'Invalid offer quota')
  if (!Array.isArray(offer.objects) || offer.objects.length < 1 || offer.objects.length > 500)
    throw new MediaError('INVALID', 'Invalid offer object list')
  let ok = false
  try {
    ok = ed25519.verify(b64uDecode(offer.sig), offerSigningBytes(offer), b64uDecode(offer.from), { zip215: false })
  } catch {
    ok = false
  }
  if (!ok) throw new MediaError('UNAUTHENTICATED', 'Offer signature invalid')
  const keys = new Set()
  for (const item of offer.objects) {
    if (!item || typeof item !== 'object') throw new MediaError('INVALID', 'Invalid offered object')
    const ref = refFromJson(item.ref)
    const k = refKey(ref)
    if (keys.has(k)) throw new MediaError('INVALID', 'Duplicate offered object')
    keys.add(k)
    if (item.ref.code !== b64uEncode(WASM_CODE_HASH)) throw new MediaError('UNSUPPORTED', 'Unapproved offered code')
  }
  if (offer.catalog !== undefined) {
    if (!offer.catalog || offer.catalog.v !== 1 || !Array.isArray(offer.catalog.stripes) || offer.catalog.stripes.length > 100)
      throw new MediaError('INVALID', 'Invalid offer catalog')
  }
  return true
}

/** Build the opaque custodian repair catalog from a manifest (no DEK/metadata). */
export function createCatalog(manifest) {
  if (!manifest || !Array.isArray(manifest.stripes)) throw new MediaError('INVALID', 'Invalid manifest')
  return {
    v: 1,
    stripes: manifest.stripes.map((s) => ({
      k: s.k,
      m: s.m,
      slots: s.slots.map((slot) => ({ salt: slot.salt, ref: refJson(slot.ref) })),
    })),
  }
}

export class Custodian {
  constructor({
    store = new MemoryStore(),
    transport = null,
    seed = null,
    quotaBytes = 2 * 1024 * 1024 * 1024,
    defaultRetentionDays = 30,
    now = () => Date.now(),
    maxObjectBytes = 1_048_576,
  } = {}) {
    this.store = store
    this.transport = transport
    this.quotaBytes = quotaBytes
    this.defaultRetentionDays = defaultRetentionDays
    this.now = now
    this.maxObjectBytes = maxObjectBytes
    if (seed) this.seed = keyFromArgs(seed)
    else {
      const stored = this.store.get('custodian-seed')
      if (stored) this.seed = Uint8Array.from(stored)
      else {
        this.seed = randomBytes(32)
        this.store.set('custodian-seed', this.seed)
      }
    }
    if (!this.seed || this.seed.length !== 32) throw new MediaError('INVALID', 'Invalid custodian seed')
    this.pub = ed25519.getPublicKey(this.seed)
  }
  _json(key) {
    const b = this.store.get(key)
    if (!b) return null
    try {
      return JSON.parse(textDec.decode(b))
    } catch {
      return null
    }
  }
  _putJson(key, v) {
    this.store.set(key, textEnc.encode(JSON.stringify(v)))
  }
  _records() {
    const out = []
    for (const k of this.store.list ? this.store.list('custody:') : []) {
      const r = this._json(k)
      if (r) out.push({ ...r, id: k.slice(8) })
    }
    return out
  }
  _usedBytes() {
    let n = 0
    for (const r of this._records()) if (r.status === 'active') n += r.bytes || 0
    return n
  }
  _objectCounts() {
    const counts = new Map()
    for (const r of this._records()) {
      if (r.status !== 'active') continue
      for (const k of r.objectKeys) counts.set(k, (counts.get(k) || 0) + 1)
    }
    return counts
  }
  status() {
    const records = this._records()
    return {
      custodian: b64uEncode(this.pub),
      quotaBytes: this.quotaBytes,
      usedBytes: this._usedBytes(),
      activeOffers: records.filter((r) => r.status === 'active').length,
      offers: records.map((r) => ({ id: r.id, status: r.status, bytes: r.bytes, expiresAt: r.expiresAt, objects: r.objectKeys.length })),
    }
  }
  list() {
    return this._records()
  }
  receipt(offerId) {
    const r = this._records().find((x) => x.id === offerId)
    return r?.receipt || null
  }

  async acceptOffer(signedOffer, { transport = this.transport, signal } = {}) {
    verifyOffer(signedOffer)
    const now = this.now()
    if (signedOffer.expiresAt <= now) throw new MediaError('INVALID', 'Offer expired')
    if (signedOffer.createdAt > now + 300000) throw new MediaError('INVALID', 'Offer timestamp is in the future')
    const existing = this._rawRecord(signedOffer.id)
    if (existing) {
      if (canonical(existing.offer) === canonical(signedOffer)) return existing.receipt
      throw new MediaError('INVALID', 'Conflicting offer id already accepted')
    }
    const used = this._usedBytes()
    if (used >= this.quotaBytes) throw new MediaError('QUOTA', 'Custodian quota is full')
    const remaining = this.quotaBytes - used
    // Bounded fetch: never accept bytes above the offer limit or remaining quota.
    const limit = Math.min(signedOffer.maxBytes, remaining)
    const staged = []
    let total = 0
    for (const item of signedOffer.objects) {
      if (signal?.aborted) throw new MediaError('CANCELLED', 'Offer cancelled')
      const ref = refFromJson(item.ref)
      if (ref.len > this.maxObjectBytes) throw new MediaError('TOO_LARGE', 'Offered object exceeds custodian object limit')
      total += ref.len
      if (total > limit) throw new MediaError('QUOTA', 'Offered objects exceed offer or custodian quota')
      let state = item.state !== undefined ? b64uDecode(item.state) : null
      if (!state) {
        if (!transport) throw new MediaError('OFFLINE', 'Object bytes missing and no transport configured')
        const res = await transport.get(ref, signal)
        state = res.state
      }
      verifyObjectState(ref, state)
      const params = encodeParams(ref.kind, state)
      staged.push({ ref, state, params })
    }
    // Commit atomically enough for local store: write objects then record.
    const objectKeys = staged.map((s) => refKey(s.ref))
    for (const s of staged) this.store.set('obj:' + refKey(s.ref), s.state)
    const expiresAt = Math.min(
      signedOffer.expiresAt,
      now + this.defaultRetentionDays * 86400000,
    )
    const receiptBody = {
      v: 1,
      offerId: signedOffer.id,
      custodian: b64uEncode(this.pub),
      objects: objectKeys,
      bytes: total,
      time: now,
      expiresAt,
      role: 'custodian',
      offerDigest: sha256Hex(textEnc.encode(canonical(signedOffer))),
    }
    const receipt = { ...receiptBody, sig: b64uEncode(ed25519.sign(textEnc.encode(canonical(receiptBody)), this.seed)) }
    const record = {
      v: 1,
      offer: signedOffer,
      from: signedOffer.from,
      objectKeys,
      bytes: total,
      acceptedAt: now,
      expiresAt,
      status: 'active',
      receipt,
      catalog: signedOffer.catalog || null,
      lastCheck: null,
    }
    this._putJson('custody:' + signedOffer.id, record)
    return receipt
  }
  _rawRecord(id) {
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{8,128}$/.test(id)) return null
    return this._json('custody:' + id)
  }
  release(offerId) {
    const rec = this._rawRecord(offerId)
    if (!rec) throw new MediaError('NOT_FOUND', 'Unknown custody offer')
    if (rec.status === 'released') return { offerId, released: true }
    const counts = this._objectCounts()
    for (const k of rec.objectKeys) {
      const n = (counts.get(k) || 1) - (rec.status === 'active' ? 1 : 0)
      if (n <= 0) {
        this.store.delete('obj:' + k)
        const metaKey = 'meta:' + k
        if (this.store.get(metaKey)) this.store.delete(metaKey)
      }
    }
    rec.status = 'released'
    rec.releasedAt = this.now()
    this._putJson('custody:' + offerId, rec)
    return { offerId, released: true }
  }
  expire() {
    const now = this.now()
    const expired = []
    for (const r of this._records()) {
      if (r.status === 'active' && r.expiresAt <= now) {
        this.release(r.id)
        expired.push(r.id)
      }
    }
    return { expired }
  }
  /** Verify local retained bytes and re-PUT exact bytes at original keys if missing. */
  async check({ transport = this.transport, signal, budgetBytes = 100 * 1024 * 1024 } = {}) {
    let used = 0
    const report = { checked: 0, localOk: 0, localBad: 0, repaired: 0, failed: [], skipped: 0 }
    const counts = this._objectCounts()
    for (const rec of this._records()) {
      if (rec.status !== 'active') continue
      for (const k of rec.objectKeys) {
        if (signal?.aborted) throw new MediaError('CANCELLED', 'Check cancelled')
        const ref = rec.offer.objects.find((o) => refKey(refFromJson(o.ref)) === k)?.ref
        if (!ref) continue
        const refObj = refFromJson(ref)
        report.checked++
        const local = this.store.get('obj:' + k)
        let validLocal = false
        if (local) {
          try {
            verifyObjectState(refObj, local)
            validLocal = true
            report.localOk++
          } catch {
            report.localBad++
            this.store.delete('obj:' + k)
          }
        }
        if (!validLocal) {
          report.failed.push({ key: k, reason: 'local-bytes-missing-or-corrupt' })
          continue
        }
        if (!transport) continue
        let needsRepair = false
        try {
          const res = await transport.get(refObj, signal)
          verifyObjectState(refObj, res.state)
        } catch (e) {
          if (e?.code === 'CANCELLED') throw e
          needsRepair = true
        }
        if (!needsRepair) continue
        if (used + local.length > budgetBytes) {
          report.skipped++
          continue
        }
        try {
          await transport.putImmutable(refObj, encodeParams(refObj.kind, local), local, signal)
          const check = await transport.get(refObj, signal)
          verifyObjectState(refObj, check.state)
          used += local.length
          report.repaired++
        } catch (e) {
          report.failed.push({ key: k, reason: e?.code || 'repair-failed' })
        }
      }
    }
    return report
  }
  async repairFromCatalog(catalog, { transport = this.transport, signal } = {}) {
    if (!transport) throw new MediaError('OFFLINE', 'Custodian repair requires a transport')
    const media = new FreeMedia({ transport, store: this.store })
    return media.repairFromCatalog(catalog, transport, { signal })
  }
}

import { sha256 as nobleSha256 } from '@noble/hashes/sha2.js'
function sha256Hex(bytes) {
  return bytesToHex(nobleSha256(bytes))
}
