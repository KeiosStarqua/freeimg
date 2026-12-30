// @ts-nocheck
// FreeMedia client engine: prepare/upload/download/thumbnail/pin/probe/repair.
// Holds no plaintext private cache: persistent stores contain only ciphertext
// objects and (vault-sealed) job/descriptor records.
import { MediaError } from './errors.ts'
import {
  LIMITS,
  KINDS,
  MAX_SHARD_STATE,
  WASM_CODE_HASH,
  WASM_CODE_HASH_HEX,
  b64uEncode,
  b64uDecode,
  bytesToHex,
  hexToBytes,
  validateRefShape,
  refToCbor,
  refKey,
  verifyObjectState,
  encodeParams,
  sameRef,
  concatBytes,
} from './protocol.ts'
import {
  sha256,
  random,
  INFO,
  deriveKey,
  decryptObject,
} from './crypto.ts'
import { reconstruct } from './rs.ts'
import { parseManifest, checkManifest, manifestStateLen, thumbnailStateLen } from './manifest.ts'
import { encodeReference, decodeReference, checkDescriptorContext } from './reference.ts'
import { preparePlan } from './prepare.ts'
import { MemoryStore } from './store.ts'

const textEnc = new TextEncoder()
const textDec = new TextDecoder('utf-8', { fatal: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const eqBytes = (a, b) => a.length === b.length && a.every((x, i) => x === b[i])
const TERMINAL = new Set(['INVALID', 'UNSUPPORTED', 'TOO_LARGE', 'UNAUTHENTICATED', 'CORRUPT', 'INSUFFICIENT_SHARDS', 'KEY_UNAVAILABLE', 'QUOTA', 'CANCELLED'])

function descToJson(d) {
  return {
    v: 1,
    mode: d.mode,
    mediaId: b64uEncode(d.mediaId),
    bindingId: b64uEncode(d.bindingId),
    conversationId: b64uEncode(d.conversationId),
    authorId: b64uEncode(d.authorId),
    epoch: d.epoch,
    manifest: refJson(d.manifest),
    profile: d.profile,
    ...(d.dek ? { dek: b64uEncode(d.dek) } : {}),
  }
}
function descFromJson(o) {
  return {
    v: 1,
    mode: o.mode,
    mediaId: b64uDecode(o.mediaId),
    bindingId: b64uDecode(o.bindingId),
    conversationId: b64uDecode(o.conversationId),
    authorId: b64uDecode(o.authorId),
    epoch: o.epoch,
    manifest: refFromJson(o.manifest),
    profile: o.profile,
    ...(o.dek ? { dek: b64uDecode(o.dek) } : {}),
  }
}
function refJson(r) {
  return { code: b64uEncode(r.code), key: b64uEncode(r.key), kind: r.kind, len: r.len, hash: b64uEncode(r.hash) }
}
function refFromJson(o) {
  return validateRefShape({
    code: b64uDecode(o.code),
    key: b64uDecode(o.key),
    kind: o.kind,
    len: o.len,
    hash: b64uDecode(o.hash),
  })
}
const roleOrder = (role) => (role === 'shard' ? 0 : role === 'thumbnail' ? 1 : 2)

async function runPool(items, concurrency, fn) {
  const limit = Math.max(1, Math.min(Number(concurrency) || 1, items.length))
  let next = 0
  let firstError
  const work = async () => {
    while (!firstError) {
      const index = next++
      if (index >= items.length) return
      try {
        await fn(items[index], index)
      } catch (e) {
        if (!firstError) firstError = e
        return
      }
    }
  }
  await Promise.all(Array.from({ length: limit }, work))
  if (firstError) throw firstError
}

export class FreeMedia {
  constructor({
    transport,
    store = new MemoryStore(),
    vault = null,
    limits = {},
    sleepFn = sleep,
    retryAttempts = 3,
    retryBaseMs = 500,
    now = () => Date.now(),
    randomBytes = random,
  }: any = {}) {
    if (!transport) throw new MediaError('INVALID', 'FreeMedia requires a transport')
    this.transport = transport
    this.store = store
    this.vault = vault
    this.limits = { ...LIMITS, ...limits }
    this.sleep = sleepFn
    this.retryAttempts = retryAttempts
    this.retryBaseMs = retryBaseMs
    this.now = now
    this.randomBytes = randomBytes
    this.jobs = new Map()
    this.descriptors = new Map()
  }

  // ---- storage helpers ---------------------------------------------------
  _get(key) {
    try {
      return this.store.get(key)
    } catch {
      return undefined
    }
  }
  _put(key, bytes) {
    this.store.set(key, bytes)
  }
  _delete(key) {
    this.store.delete(key)
  }
  _json(key) {
    const b = this._get(key)
    if (!b) return null
    try {
      return JSON.parse(textDec.decode(b))
    } catch {
      return null
    }
  }
  _putJson(key, value) {
    this._put(key, textEnc.encode(JSON.stringify(value)))
  }
  _seal(bytes) {
    if (!this.vault) throw new MediaError('KEY_UNAVAILABLE', 'A vault is required to persist private metadata')
    return this.vault.seal(bytes)
  }
  _open(bytes) {
    if (!this.vault) throw new MediaError('KEY_UNAVAILABLE', 'A vault is required to open sealed metadata')
    return this.vault.open(bytes)
  }
  _cacheObject(ref, state) {
    verifyObjectState(ref, state)
    const key = 'obj:' + refKey(ref)
    const existing = this._get(key)
    if (existing && eqBytes(existing, state)) {
      this._touch(refKey(ref))
      return
    }
    this._put(key, state)
    this._putJson('meta:' + refKey(ref), { size: state.length, lastAccess: this.now(), pinned: false })
    this._evict()
  }
  _touch(refKey) {
    const meta = this._json('meta:' + refKey)
    if (meta) {
      meta.lastAccess = this.now()
      this._putJson('meta:' + refKey, meta)
    }
  }
  _pinnedKeys() {
    const out = new Set()
    for (const k of this.store.list ? this.store.list('pin:') : []) {
      let rec = this._json(k)
      if (!rec) continue
      if (rec.sealed) {
        try {
          rec = JSON.parse(textDec.decode(this._open(b64uDecode(rec.sealed))))
        } catch {
          continue
        }
      }
      for (const key of rec.objectKeys || []) out.add(key)
    }
    return out
  }
  _evict() {
    const pinned = this._pinnedKeys()
    let total = 0
    const entries = []
    for (const k of this.store.list ? this.store.list('obj:') : []) {
      const v = this._get(k)
      const rk = k.slice(4)
      const meta = this._json('meta:' + rk) || { size: v?.length || 0, lastAccess: 0 }
      total += v?.length || 0
      entries.push({ k, rk, size: v?.length || 0, lastAccess: meta.lastAccess || 0 })
    }
    if (total <= this.limits.cacheBytes) return
    entries.sort((a, b) => (pinned.has(a.rk) ? 1 : 0) - (pinned.has(b.rk) ? 1 : 0) || a.lastAccess - b.lastAccess)
    for (const e of entries) {
      if (total <= this.limits.cacheBytes) break
      if (pinned.has(e.rk)) continue
      this._delete(e.k)
      this._delete('meta:' + e.rk)
      total -= e.size
    }
  }
  _cachedObject(ref) {
    const key = 'obj:' + refKey(ref)
    const b = this._get(key)
    if (!b) return null
    try {
      verifyObjectState(ref, b)
      return b
    } catch {
      this._delete(key)
      this._delete('meta:' + refKey(ref))
      return null
    }
  }
  _putDescriptor(desc) {
    const id = bytesToHex(desc.mediaId)
    this.descriptors.set(id, desc)
    const json = textEnc.encode(JSON.stringify(descToJson(desc)))
    if (desc.mode === 'private' && this.store.persistent) {
      this._put('sdesc:' + id, this._seal(json))
    } else {
      this._put('desc:' + id, json)
    }
  }
  _getDescriptor(mediaIdHex) {
    if (this.descriptors.has(mediaIdHex)) return this.descriptors.get(mediaIdHex)
    let b = this._get('desc:' + mediaIdHex)
    if (!b) {
      const s = this._get('sdesc:' + mediaIdHex)
      if (!s) return null
      b = this._open(s)
    }
    try {
      const d = descFromJson(JSON.parse(textDec.decode(b)))
      this.descriptors.set(mediaIdHex, d)
      return d
    } catch {
      return null
    }
  }
  _serializeJob(job) {
    return JSON.stringify({
      ...job,
      descriptor: descToJson(job.descriptor),
      objects: job.objects.map((o) => ({ ...o, ref: refJson(o.ref) })),
    })
  }
  _parseJob(raw) {
    const job = JSON.parse(textDec.decode(raw))
    job.descriptor = descFromJson(job.descriptor)
    for (const obj of job.objects) obj.ref = refFromJson(obj.ref)
    return job
  }
  _saveJob(job) {
    job.updatedAt = this.now()
    const raw = textEnc.encode(this._serializeJob(job))
    if (job.mode === 'private' && this.store.persistent) {
      this._put('sjob:' + job.jobId, this._seal(raw))
      this._delete('job:' + job.jobId)
    } else {
      this._put('job:' + job.jobId, raw)
    }
    this.jobs.set(job.jobId, job)
  }
  _loadJob(jobId) {
    if (this.jobs.has(jobId)) return this.jobs.get(jobId)
    let raw = this._get('job:' + jobId)
    if (!raw) {
      const sealed = this._get('sjob:' + jobId)
      if (sealed) raw = this._open(sealed)
    }
    if (!raw) return null
    const job = this._parseJob(raw)
    this.jobs.set(jobId, job)
    return job
  }
  _allJobs() {
    const ids = new Set()
    for (const prefix of ['job:', 'sjob:']) {
      for (const k of this.store.list ? this.store.list(prefix) : []) ids.add(k.slice(prefix.length))
    }
    for (const id of this.jobs.keys()) ids.add(id)
    const out = []
    for (const id of ids) {
      try {
        const j = this._loadJob(id)
        if (j) out.push(j)
      } catch {}
    }
    return out
  }

  // ---- retry -------------------------------------------------------------
  async _retry(fn, { signal, label = '' } = {}) {
    let lastErr
    for (let attempt = 0; attempt < this.retryAttempts; attempt++) {
      if (signal?.aborted) throw new MediaError('CANCELLED', 'Operation cancelled')
      try {
        return await fn(attempt)
      } catch (e) {
        lastErr = e instanceof MediaError ? e : new MediaError('INVALID', e?.message || String(e))
        if (TERMINAL.has(lastErr.code) || lastErr.code === 'OFFLINE' && attempt === this.retryAttempts - 1) break
        if (attempt < this.retryAttempts - 1) {
          const base = this.retryBaseMs * 2 ** attempt
          const delay = base ? Math.floor(Math.random() * base) + 1 : 0
          await this.sleep(delay)
        }
      }
    }
    throw lastErr
  }

  // ---- prepare / upload --------------------------------------------------
  async prepare(file, options = {}) {
    const plan = preparePlan(file, {
      ...options,
      random: options.random || this.randomBytes,
      maxBytes: options.maxBytes ?? this.limits.fileBytes,
    })
    const descriptor = plan.descriptor
    const job = {
      v: 1,
      jobId: plan.jobId,
      phase: 'OBJECTS_STAGED',
      mode: plan.mode,
      createdAt: this.now(),
      descriptor,
      reference: null,
      objects: plan.objects.map((o) => ({
        role: o.role,
        ...(o.stripe !== undefined ? { stripe: o.stripe } : {}),
        ...(o.slot !== undefined ? { slot: o.slot } : {}),
        ref: o.ref,
        params: b64uEncode(o.params),
      })),
      receipts: {},
      evidence: {},
    }
    job.reference = encodeReference(descriptor)
    // Persist exact sealed object bytes before any network write.
    for (const o of plan.objects) this._cacheObject(o.ref, o.state)
    this._putDescriptor(descriptor)
    this._saveJob(job)
    return {
      jobId: job.jobId,
      bindingId: plan.bindingId,
      mediaId: plan.mediaId,
      mode: plan.mode,
      phase: job.phase,
      reference: job.reference,
      objectCount: job.objects.length,
      descriptor,
    }
  }

  async upload(jobId, { signal, commit, onProgress, verifyCommitAudience, audience } = {}) {
    const job = this._loadJob(jobId)
    if (!job) throw new MediaError('NOT_FOUND', 'Unknown upload job')
    if (job.phase === 'COMMITTED') return job.reference
    const descriptor = job.descriptor
    const report = (event) => {
      try {
        onProgress?.(event)
      } catch {}
    }
    const objects = [...job.objects].sort((a, b) => roleOrder(a.role) - roleOrder(b.role))
    try {
      job.phase = 'SHARDS_PUT'
      this._saveJob(job)
      const totalBytes = objects.reduce((n, o) => {
        const s = this._cachedObject(o.ref)
        return n + (s?.length || 0)
      }, 0)
      let doneBytes = 0
      const concurrency = this.limits.activeTransfers
      await runPool(objects, concurrency, async (o) => {
        if (signal?.aborted) throw new MediaError('CANCELLED', 'Upload cancelled')
        const state = this._cachedObject(o.ref)
        if (!state) throw new MediaError('CORRUPT_CACHE', 'Staged object bytes are missing')
        const params = b64uDecode(o.params)
        const key = refKey(o.ref)
        if (job.receipts[key]?.put) {
          doneBytes += state.length
          return
        }
        await this._retry(
          (attempt) =>
            this.transport.putImmutable(o.ref, params, state, signal, {
              checkExisting: attempt > 0,
            }),
          { signal },
        )
        job.receipts[key] = { put: true, at: this.now() }
        job.evidence[key] = { ...(job.evidence[key] || {}), PUT_ACCEPTED: this.now() }
        this._saveJob(job)
        doneBytes += state.length
        report({ phase: 'SHARDS_PUT', object: o.role, doneBytes, totalBytes })
      })
      job.phase = 'VERIFYING'
      this._saveJob(job)
      await runPool(objects, concurrency, async (o) => {
        if (signal?.aborted) throw new MediaError('CANCELLED', 'Upload cancelled')
        const state = this._cachedObject(o.ref)
        const fetched = await this._retry(() => this.transport.get(o.ref, signal), { signal })
        if (!eqBytes(fetched.state, state)) throw new MediaError('CORRUPT', 'Readback object differs from staged state')
        verifyObjectState(o.ref, fetched.state)
        job.evidence[refKey(o.ref)] = { ...(job.evidence[refKey(o.ref)] || {}), FETCH_VERIFIED: this.now() }
      })
      this._saveJob(job)
      if (verifyCommitAudience) await verifyCommitAudience(audience)
      if (signal?.aborted) throw new MediaError('CANCELLED', 'Upload cancelled')
      if (commit) {
        try {
          job.phase = 'COMMIT_PENDING'
          this._saveJob(job)
          await commit(job.reference)
        } catch (e) {
          // Unknown commit outcome: keep the job resumable and never resend a different payload.
          job.lastError = String(e?.message || e)
          this._saveJob(job)
          throw e
        }
        job.phase = 'COMMITTED'
        job.committedAt = this.now()
        this._saveJob(job)
        report({ phase: 'COMMITTED', reference: job.reference })
      } else {
        job.phase = 'VERIFIED'
        this._saveJob(job)
        report({ phase: 'VERIFIED', reference: job.reference })
      }
      return job.reference
    } catch (e) {
      if (e instanceof MediaError && e.code === 'CANCELLED') {
        if (job.phase !== 'COMMITTED') {
          job.phase = 'CANCELED'
          this._saveJob(job)
        }
      } else if (job.phase !== 'COMMITTED') {
        job.phase = job.phase === 'COMMIT_PENDING' ? 'COMMIT_PENDING' : 'RETRY_WAIT'
        job.lastError = String(e?.message || e)
        try {
          this._saveJob(job)
        } catch {}
      }
      throw e
    }
  }

  /** Retry a pending River commit for an already verified job. */
  async commitJob(jobId, commit) {
    const job = this._loadJob(jobId)
    if (!job) throw new MediaError('NOT_FOUND', 'Unknown upload job')
    if (job.phase === 'COMMITTED') return job.reference
    if (!['VERIFIED', 'COMMIT_PENDING', 'RETRY_WAIT', 'CANCELED', 'SHARDS_PUT', 'VERIFYING'].includes(job.phase))
      throw new MediaError('INVALID', 'Job is not ready to commit')
    const descriptor = job.descriptor
    const reference = encodeReference(descriptor)
    job.reference = reference
    job.phase = 'COMMIT_PENDING'
    this._saveJob(job)
    await commit(reference)
    job.phase = 'COMMITTED'
    job.committedAt = this.now()
    this._saveJob(job)
    return reference
  }

  async cancel(jobId) {
    const job = this._loadJob(jobId)
    if (!job) throw new MediaError('NOT_FOUND', 'Unknown upload job')
    if (job.phase === 'COMMITTED') throw new MediaError('INVALID', 'Committed messages cannot be unsent')
    job.phase = 'CANCELED'
    this._saveJob(job)
    return { jobId, phase: job.phase }
  }

  // ---- fetch / decode helpers -------------------------------------------
  async _fetchRef(ref, { signal, cache = true, attempts } = {}) {
    if (cache) {
      const cached = this._cachedObject(ref)
      if (cached) return { state: cached, source: 'cache' }
    }
    let lastErr
    const tries = attempts ?? this.retryAttempts
    for (let attempt = 0; attempt < tries; attempt++) {
      if (signal?.aborted) throw new MediaError('CANCELLED', 'Download cancelled')
      try {
        const res = await this.transport.get(ref, signal)
        if (!(res?.state instanceof Uint8Array)) throw new MediaError('CORRUPT', 'Transport returned no state')
        verifyObjectState(ref, res.state)
        this._cacheObject(ref, res.state)
        return { state: res.state, source: 'network' }
      } catch (e) {
        lastErr = e instanceof MediaError ? e : new MediaError('INVALID', e?.message || String(e))
        if (!['TIMEOUT', 'OFFLINE'].includes(lastErr.code)) break
        if (attempt < tries - 1) {
          const base = this.retryBaseMs * 2 ** attempt
          await this.sleep(base ? Math.floor(Math.random() * base) + 1 : 0)
        }
      }
    }
    throw lastErr
  }

  _resolveDescriptor(input, options = {}) {
    let desc
    if (typeof input === 'string') {
      let hex = /^[0-9a-fA-F]{64}$/.test(input) ? input.toLowerCase() : null
      if (!hex) {
        try {
          const b = b64uDecode(input)
          if (b.length === 32) hex = bytesToHex(b)
        } catch {}
      }
      if (hex) {
        desc = this._getDescriptor(hex)
        if (!desc) {
          const pin = this._readPin(hex)
          if (pin?.descriptor) desc = descFromJson(pin.descriptor)
        }
        if (!desc) throw new MediaError('KEY_UNAVAILABLE', 'Unknown media descriptor')
      } else {
        try {
          desc = decodeReference(JSON.parse(input))
        } catch {
          throw new MediaError('INVALID', 'Invalid media record')
        }
      }
    } else if (input && input.kind === 'media') desc = decodeReference(input)
    else if (input && input.manifest && input.v === 1) desc = input
    else if (input && input.mediaId instanceof Uint8Array) desc = input
    else if (input instanceof Uint8Array && input.length === 32) {
      desc = this._getDescriptor(bytesToHex(input))
      if (!desc) {
        const pin = this._readPin(bytesToHex(input))
        if (pin?.descriptor) desc = descFromJson(pin.descriptor)
      }
      if (!desc) throw new MediaError('KEY_UNAVAILABLE', 'Unknown media descriptor')
    } else throw new MediaError('INVALID', 'Invalid media record')
    if (desc.mode === 'private' && !desc.dek) throw new MediaError('KEY_UNAVAILABLE', 'Private media key is unavailable')
    const ctx = options.context || options
    if (options.requireContext !== false) {
      if (ctx.conversationId === undefined || ctx.authorId === undefined)
        throw new MediaError('UNAUTHENTICATED', 'Missing conversation context')
      checkDescriptorContext(desc, ctx)
    }
    return desc
  }

  _context(desc) {
    return {
      mediaId: desc.mediaId,
      bindingId: desc.bindingId,
      conversationId: desc.conversationId,
      authorId: desc.authorId,
      epoch: desc.epoch,
    }
  }

  async _loadManifest(desc, { signal } = {}) {
    let state
    try {
      state = (await this._fetchRef(desc.manifest, { signal })).state
    } catch (e) {
      if (e instanceof MediaError && e.code === 'CORRUPT') throw new MediaError('MANIFEST_UNAVAILABLE', 'Manifest failed verification')
      if (e instanceof MediaError && ['NOT_FOUND', 'TIMEOUT', 'OFFLINE'].includes(e.code)) {
        const err = new MediaError('MANIFEST_UNAVAILABLE', 'Manifest is unavailable')
        err.cause = e
        throw err
      }
      throw e
    }
    let plain
    if (desc.mode === 'private') {
      const key = deriveKey(desc.dek, desc.mediaId, INFO.manifest)
      const plainLen = desc.manifest.len - 16
      if (plainLen <= 0 || desc.manifest.len > 256 * 1024 + 16) throw new MediaError('CORRUPT', 'Invalid private manifest length')
      plain = decryptObject({
        key,
        ctx: this._context(desc),
        kind: 'manifest',
        index: 0,
        ciphertext: state,
        plaintextLen: plainLen,
      })
    } else {
      plain = state
    }
    const manifest = parseManifest(plain)
    checkManifest(manifest, desc)
    if (manifest.mode !== desc.mode) throw new MediaError('INVALID', 'Manifest mode mismatch')
    return { manifest, plainManifest: plain, state }
  }

  async thumbnail(record, options = {}, signal) {
    const desc = this._resolveDescriptor(record, options)
    this._putDescriptor(desc)
    const { manifest } = await this._loadManifest(desc, { signal })
    const entry = manifest.thumbnail
    if (!entry) return null
    const { state } = await this._fetchRef(entry.ref, { signal })
    let bytes
    if (desc.mode === 'private') {
      const key = deriveKey(desc.dek, desc.mediaId, INFO.thumbnail)
      bytes = decryptObject({
        key,
        ctx: this._context(desc),
        kind: 'thumbnail',
        index: 0,
        ciphertext: state,
        plaintextLen: entry.size,
      })
      if (bytes.length !== entry.size) throw new MediaError('CORRUPT', 'Thumbnail length mismatch')
    } else {
      bytes = state
      if (bytes.length !== entry.size) throw new MediaError('CORRUPT', 'Thumbnail length mismatch')
    }
    return { bytes, mime: entry.mime, width: entry.width, height: entry.height }
  }

  async download(record, options = {}, signal) {
    const desc = this._resolveDescriptor(record, options)
    this._putDescriptor(desc)
    const { manifest } = await this._loadManifest(desc, { signal })
    const B = manifest.shardCapacity
    const keys = desc.mode === 'private' ? { data: deriveKey(desc.dek, desc.mediaId, INFO.data) } : null
    const ctx = this._context(desc)
    const evidence = { objects: {}, reconstructed: [], missing: [] }
    const chunks = []
    let globalBase = 0
    let totalData = manifest.stripes.reduce((n, s) => n + s.k, 0)
    for (let si = 0; si < manifest.stripes.length; si++) {
      const stripe = manifest.stripes[si]
      const { k, m, slots } = stripe
      const valid = new Map()
      const fetchSlot = async (idx) => {
        const slot = slots[idx]
        try {
          const { state, source } = await this._fetchRef(slot.ref, { signal })
          verifyObjectState(slot.ref, state)
          if (!equalBytes(state.subarray(0, 16), slot.salt)) throw new MediaError('CORRUPT', 'Shard salt mismatch')
          const encoded = state.subarray(16)
          const expectedEncLen = B + (desc.mode === 'private' ? 16 : 0)
          if (encoded.length !== expectedEncLen) throw new MediaError('CORRUPT', 'Shard payload length mismatch')
          valid.set(idx, encoded)
          evidence.objects[refKey(slot.ref)] = { source, verified: true }
        } catch (e) {
          const code = e instanceof MediaError ? e.code : 'INVALID'
          evidence.missing.push({ mediaId: bytesToHex(manifest.mediaId), stripe: si, slot: idx, code })
          evidence.objects[refKey(slot.ref)] = { verified: false, code }
        }
      }
      for (let idx = 0; idx < k; idx++) await fetchSlot(idx)
      for (let idx = k; idx < k + m && valid.size < k; idx++) await fetchSlot(idx)
      if (valid.size < k) {
        throw new MediaError('INSUFFICIENT_SHARDS', 'Too few valid shards in stripe ' + si, {
          stripe: si,
          verified: valid.size,
          required: k,
        })
      }
      let all = valid
      if (valid.size < k + m) {
        try {
          all = reconstruct(k, m, valid)
        } catch (e) {
          throw e instanceof MediaError ? e : new MediaError('INSUFFICIENT_SHARDS', 'Stripe reconstruction failed')
        }
      }
      for (let idx = 0; idx < k; idx++) {
        const slot = slots[idx]
        let encoded = all.get(idx)
        if (!valid.has(idx)) {
          // Reconstructed shard must match the committed salt/ref exactly before use.
          const rebuiltState = concatBytes(slot.salt, encoded)
          verifyObjectState(slot.ref, rebuiltState)
          this._cacheObject(slot.ref, rebuiltState)
          evidence.reconstructed.push(refKey(slot.ref))
        }
        let padded
        if (desc.mode === 'private') {
          padded = decryptObject({
            key: keys.data,
            ctx,
            kind: 'data',
            index: globalBase + idx,
            ciphertext: encoded,
            plaintextLen: B,
          })
        } else {
          if (encoded.length !== B) throw new MediaError('CORRUPT', 'Data shard length mismatch')
          padded = encoded
        }
        const start = (globalBase + idx) * B
        const len = Math.min(B, manifest.originalSize - start)
        if (len < 0) throw new MediaError('CORRUPT', 'Manifest size exceeds data')
        chunks.push(padded.subarray(0, len))
      }
      globalBase += k
    }
    if (globalBase !== totalData) throw new MediaError('CORRUPT', 'Data shard count mismatch')
    const out = new Uint8Array(manifest.originalSize)
    let at = 0
    for (const c of chunks) {
      if (at + c.length > out.length) throw new MediaError('CORRUPT', 'Reconstructed file exceeds expected size')
      out.set(c, at)
      at += c.length
    }
    if (at !== manifest.originalSize) throw new MediaError('CORRUPT', 'Reconstructed file size mismatch')
    if (!eqBytes(sha256(out), manifest.fileHash)) throw new MediaError('CORRUPT', 'Whole-file hash mismatch')
    return { bytes: out, manifest, descriptor: desc, evidence }
  }

  // ---- pin / cache / status ---------------------------------------------
  _pinId(mediaId) {
    const hex = mediaId instanceof Uint8Array ? bytesToHex(mediaId) : String(mediaId)
    return 'pin:' + hex
  }
  _readPin(mediaId) {
    const raw = this._json(this._pinId(mediaId))
    if (!raw) return null
    if (raw.sealed) {
      try {
        return JSON.parse(textDec.decode(this._open(b64uDecode(raw.sealed))))
      } catch {
        return null
      }
    }
    return raw
  }
  _writePin(mediaId, record) {
    const id = bytesToHex(mediaId instanceof Uint8Array ? mediaId : b64uDecode(String(mediaId)))
    const json = JSON.stringify(record)
    if (record.descriptor?.mode === 'private' && this.store.persistent) {
      this._putJson('pin:' + id, { sealed: b64uEncode(this._seal(textEnc.encode(json))) })
    } else {
      this._putJson('pin:' + id, JSON.parse(json))
    }
  }
  async pin(record, policy = {}) {
    const desc = this._resolveDescriptor(record, { requireContext: false })
    this._putDescriptor(desc)
    const { manifest } = await this._loadManifest(desc)
    const objectKeys = [desc.manifest, ...(manifest.thumbnail ? [manifest.thumbnail.ref] : [])]
    for (const stripe of manifest.stripes) for (const slot of stripe.slots) objectKeys.push(slot.ref)
    const retentionDays = Number.isFinite(policy.retentionDays) ? Math.max(0, policy.retentionDays) : this.limits.senderRetentionDays
    const rec = {
      v: 1,
      mediaId: b64uEncode(desc.mediaId),
      descriptor: descToJson(desc),
      objectKeys: objectKeys.map(refKey),
      pinnedAt: this.now(),
      retentionUntil: this.now() + retentionDays * 86400000,
      policy: { retentionDays, pin: true },
    }
    this._writePin(desc.mediaId, rec)
    for (const ref of objectKeys) {
      const meta = this._json('meta:' + refKey(ref))
      if (meta) {
        meta.pinned = true
        this._putJson('meta:' + refKey(ref), meta)
      }
    }
    return { mediaId: rec.mediaId, pinned: true, retentionUntil: rec.retentionUntil, objectCount: objectKeys.length }
  }
  async unpin(mediaId) {
    let id
    if (mediaId instanceof Uint8Array) id = bytesToHex(mediaId)
    else if (/^[0-9a-fA-F]{64}$/.test(String(mediaId))) id = String(mediaId).toLowerCase()
    else id = bytesToHex(b64uDecode(String(mediaId)))
    this._delete('pin:' + id)
    return { mediaId: b64uEncode(hexToBytes(id)), pinned: false }
  }
  async clearUnpinnedCache() {
    const pinned = this._pinnedKeys()
    let removed = 0
    let bytes = 0
    for (const k of this.store.list ? this.store.list('obj:') : []) {
      const rk = k.slice(4)
      if (pinned.has(rk)) continue
      const v = this._get(k)
      bytes += v?.length || 0
      this._delete(k)
      this._delete('meta:' + rk)
      removed++
    }
    return { removed, bytes }
  }
  async getStatus(mediaId) {
    let id
    if (mediaId instanceof Uint8Array) id = bytesToHex(mediaId)
    else if (/^[0-9a-fA-F]{64}$/.test(String(mediaId))) id = String(mediaId).toLowerCase()
    else {
      try {
        id = bytesToHex(b64uDecode(String(mediaId)))
      } catch {
        id = String(mediaId)
      }
    }
    let job = null
    for (const j of this._allJobs()) {
      if (j.jobId === id || j.descriptor?.mediaId?.length === 32 && bytesToHex(j.descriptor.mediaId) === id) job = j
    }
    let pin = null
    try {
      pin = this._readPin(id)
    } catch {}
    if (!pin && /^[0-9a-f]{64}$/.test(id)) pin = null
    return {
      mediaId: id,
      phase: job?.phase || (pin ? 'RETAINED' : 'UNKNOWN'),
      pinned: !!pin,
      retentionUntil: pin?.retentionUntil || null,
      lastError: job?.lastError || null,
      objects: job?.objects?.length || (pin?.objectKeys?.length ?? 0),
    }
  }

  // ---- availability probe / repair --------------------------------------
  async probe(record, options = {}) {
    const desc = this._resolveDescriptor(record, { requireContext: false, ...options })
    let manifest
    let manifestState
    let manifestLevel
    let budget = options.budgetBytes ?? this.limits.probeDailyBytes
    let used = 0
    const observations = []
    try {
      const res = await this._fetchRef(desc.manifest, { signal: options.signal })
      manifestState = res.state
      used += res.state.length
      observations.push({ ref: refKey(desc.manifest), role: 'manifest', level: res.source === 'cache' ? 'LOCAL_VERIFIED' : 'FETCH_VERIFIED' })
      manifestLevel = res.source === 'cache' ? 'LOCAL_VERIFIED' : 'FETCH_VERIFIED'
      const plain =
        desc.mode === 'private'
          ? decryptObject({
              key: deriveKey(desc.dek, desc.mediaId, INFO.manifest),
              ctx: this._context(desc),
              kind: 'manifest',
              index: 0,
              ciphertext: res.state,
              plaintextLen: desc.manifest.len - 16,
            })
          : res.state
      manifest = parseManifest(plain)
      checkManifest(manifest, desc)
    } catch (e) {
      const code = e instanceof MediaError ? e.code : 'INVALID'
      return {
        mediaId: b64uEncode(desc.mediaId),
        scope: 'current observed sources',
        manifestAvailable: false,
        keyAvailable: desc.mode === 'public' || !!desc.dek,
        status: 'MANIFEST_UNAVAILABLE',
        error: code,
        checkedAt: this.now(),
        budgetUsed: used,
        observations,
      }
    }
    const refs = [desc.manifest]
    if (manifest.thumbnail) refs.push(manifest.thumbnail.ref)
    for (const s of manifest.stripes) for (const slot of s.slots) refs.push(slot.ref)
    const seen = new Set()
    const unique = []
    for (const ref of refs) {
      const k = refKey(ref)
      if (seen.has(k)) continue
      seen.add(k)
      unique.push(ref)
    }
    const perObject = []
    for (const ref of unique) {
      const k = refKey(ref)
      if (k === refKey(desc.manifest)) {
        perObject.push({ key: k, verified: true, level: manifestLevel, source: manifestLevel === 'LOCAL_VERIFIED' ? 'cache' : 'network' })
        continue
      }
      if (options.signal?.aborted) throw new MediaError('CANCELLED', 'Probe cancelled')
      const cached = this._cachedObject(ref)
      if (cached) {
        perObject.push({ key: k, verified: true, level: 'LOCAL_VERIFIED', source: 'cache' })
        continue
      }
      if (used + ref.len > budget) {
        perObject.push({ key: k, verified: false, level: 'UNKNOWN', reason: 'BUDGET' })
        continue
      }
      try {
        const res = await this.transport.get(ref, options.signal)
        verifyObjectState(ref, res.state)
        this._cacheObject(ref, res.state)
        used += res.state.length
        perObject.push({ key: k, verified: true, level: 'FETCH_VERIFIED', source: 'network' })
      } catch (e) {
        perObject.push({ key: k, verified: false, level: 'UNKNOWN', reason: e?.code || 'INVALID' })
      }
    }
    const byKey = new Map(perObject.map((o) => [o.key, o]))
    let allPresent = true
    let anyDegraded = false
    let anyUnrecoverable = false
    const stripes = []
    for (let si = 0; si < manifest.stripes.length; si++) {
      const s = manifest.stripes[si]
      let verified = 0
      let missing = 0
      for (const slot of s.slots) {
        const o = byKey.get(refKey(slot.ref))
        if (o?.verified) verified++
        else {
          missing++
          if (o?.reason !== 'BUDGET') allPresent = false
          if (o?.reason === 'BUDGET') allPresent = false
        }
      }
      const status = verified >= s.k ? (missing ? 'DEGRADED' : 'OK') : 'UNRECOVERABLE_OBSERVED'
      if (status === 'DEGRADED') anyDegraded = true
      if (status === 'UNRECOVERABLE_OBSERVED') anyUnrecoverable = true
      stripes.push({ stripe: si, k: s.k, m: s.m, verified, recoverable: verified >= s.k, status })
    }
    const thumb = manifest.thumbnail ? byKey.get(refKey(manifest.thumbnail.ref)) : null
    if (manifest.thumbnail && !thumb?.verified) anyDegraded = true
    const status = anyUnrecoverable ? 'UNRECOVERABLE_OBSERVED' : allPresent ? 'VERIFIED' : anyDegraded ? 'DEGRADED' : 'UNKNOWN'
    return {
      mediaId: b64uEncode(desc.mediaId),
      scope: 'current observed sources',
      manifestAvailable: true,
      keyAvailable: desc.mode === 'public' || !!desc.dek,
      status,
      stripes,
      objects: perObject,
      thumbnail: manifest.thumbnail ? { verified: !!thumb?.verified, level: thumb?.level || 'UNKNOWN' } : null,
      checkedAt: this.now(),
      budgetUsed: used,
    }
  }

  async repair(mediaId, options = {}) {
    const desc = this._resolveDescriptor(mediaId, { requireContext: false, ...options })
    const signal = options.signal
    const budget = options.budgetBytes ?? this.limits.repairDailyBytes
    let used = 0
    let manifestState
    let manifest
    try {
      const res = await this._fetchRef(desc.manifest, { signal, cache: true })
      manifestState = res.state
      const plain =
        desc.mode === 'private'
          ? decryptObject({
              key: deriveKey(desc.dek, desc.mediaId, INFO.manifest),
              ctx: this._context(desc),
              kind: 'manifest',
              index: 0,
              ciphertext: manifestState,
              plaintextLen: desc.manifest.len - 16,
            })
          : manifestState
      manifest = parseManifest(plain)
      checkManifest(manifest, desc)
    } catch {
      return { mediaId: b64uEncode(desc.mediaId), repaired: [], unrecoverable: ['manifest-metadata'], status: 'UNRECOVERABLE_OBSERVED', scope: 'current observed sources' }
    }
    const repaired = []
    const unrecoverable = []
    const networkOk = async (ref) => {
      try {
        const res = await this.transport.get(ref, signal)
        verifyObjectState(ref, res.state)
        return res.state
      } catch (e) {
        if (e instanceof MediaError && e.code === 'CANCELLED') throw e
        return null
      }
    }
    const putVerify = async (ref, state) => {
      verifyObjectState(ref, state)
      if (used + state.length > budget) throw new MediaError('QUOTA', 'Repair budget exceeded')
      await this.transport.putImmutable(ref, encodeParams(ref.kind, state), state, signal)
      const back = await this.transport.get(ref, signal)
      verifyObjectState(ref, back.state)
      if (!equalBytes(back.state, state)) throw new MediaError('CORRUPT', 'Repair readback mismatch')
      used += state.length
      this._cacheObject(ref, state)
      repaired.push(refKey(ref))
    }
    for (let si = 0; si < manifest.stripes.length; si++) {
      const s = manifest.stripes[si]
      const valid = new Map()
      const present = new Set()
      for (let idx = 0; idx < s.k + s.m; idx++) {
        const slot = s.slots[idx]
        let local = this._cachedObject(slot.ref)
        if (local) {
          try {
            if (!equalBytes(local.subarray(0, 16), slot.salt)) local = null
          } catch {
            local = null
          }
        }
        const net = await networkOk(slot.ref)
        if (net) present.add(idx)
        if (net && !equalBytes(net.subarray(0, 16), slot.salt)) {
          present.delete(idx)
        }
        const state = local || (net && equalBytes(net.subarray(0, 16), slot.salt) ? net : null)
        if (state) {
          try {
            verifyObjectState(slot.ref, state)
            valid.set(idx, state.subarray(16))
            if (!local) {
              this._cacheObject(slot.ref, state)
              used += state.length
            }
          } catch {}
        }
      }
      if (valid.size < s.k) {
        unrecoverable.push(si)
        continue
      }
      let all = valid
      if (valid.size < s.k + s.m) {
        try {
          all = reconstruct(s.k, s.m, valid)
        } catch {
          unrecoverable.push(si)
          continue
        }
      }
      for (let idx = 0; idx < s.k + s.m; idx++) {
        if (present.has(idx)) continue
        const slot = s.slots[idx]
        const payload = valid.has(idx) ? valid.get(idx) : all.get(idx)
        const state = concatBytes(slot.salt, payload)
        if (!equalBytes(sha256(state), slot.ref.hash)) {
          unrecoverable.push(si)
          break
        }
        if (state.length !== slot.ref.len) {
          unrecoverable.push(si)
          break
        }
        try {
          await putVerify(slot.ref, state)
        } catch (e) {
          if (e instanceof MediaError && e.code === 'CANCELLED') throw e
          unrecoverable.push(si)
          break
        }
      }
    }
    for (const [role, ref, state] of [
      ['manifest', desc.manifest, manifestState],
      ...(manifest.thumbnail ? [['thumbnail', manifest.thumbnail.ref, this._cachedObject(manifest.thumbnail.ref)]] : []),
    ]) {
      if (!state) {
        unrecoverable.push(role)
        continue
      }
      if (await networkOk(ref)) continue
      try {
        await putVerify(ref, state)
      } catch (e) {
        if (e instanceof MediaError && e.code === 'CANCELLED') throw e
        unrecoverable.push(role)
      }
    }
    const status = unrecoverable.length ? (repaired.length ? 'DEGRADED' : 'UNRECOVERABLE_OBSERVED') : 'VERIFIED'
    return { mediaId: b64uEncode(desc.mediaId), repaired, unrecoverable, status, scope: 'current observed sources', budgetUsed: used }
  }

  /** Custodian repair from an opaque repair catalog (no content keys). */
  async repairFromCatalog(catalog, transport = this.transport, { signal } = {}) {
    if (!catalog || catalog.v !== 1 || !Array.isArray(catalog.stripes)) throw new MediaError('INVALID', 'Invalid repair catalog')
    if (catalog.stripes.length > 100) throw new MediaError('INVALID', 'Too many catalog stripes')
    const repaired = []
    const unrecoverable = []
    for (let si = 0; si < catalog.stripes.length; si++) {
      const stripe = catalog.stripes[si]
      if (!Number.isInteger(stripe.k) || !Number.isInteger(stripe.m) || stripe.k < 1 || stripe.k > 8 || stripe.m < 0 || stripe.m > 2 || stripe.m > stripe.k || !Array.isArray(stripe.slots) || stripe.slots.length !== stripe.k + stripe.m) {
        throw new MediaError('INVALID', 'Invalid catalog stripe')
      }
      const valid = new Map()
      for (let idx = 0; idx < stripe.slots.length; idx++) {
        const slot = stripe.slots[idx]
        let ref
        if (slot.ref && typeof slot.ref === 'object' && typeof slot.ref.code === 'string') {
          ref = validateRefShape({
            code: b64uDecode(slot.ref.code),
            key: b64uDecode(slot.ref.key),
            kind: slot.ref.kind,
            len: slot.ref.len,
            hash: b64uDecode(slot.ref.hash),
          })
        } else ref = validateRefShape(slot.ref)
        const salt = typeof slot.salt === 'string' ? b64uDecode(slot.salt) : slot.salt
        if (!(salt instanceof Uint8Array) || salt.length !== 16) throw new MediaError('INVALID', 'Invalid catalog slot')
        try {
          const res = await transport.get(ref, signal)
          verifyObjectState(ref, res.state)
          if (!equalBytes(res.state.subarray(0, 16), salt)) continue
          valid.set(idx, res.state.subarray(16))
        } catch {}
      }
      if (valid.size < stripe.k) {
        unrecoverable.push(si)
        continue
      }
      let all = valid
      if (valid.size < stripe.k + stripe.m) all = reconstruct(stripe.k, stripe.m, valid)
      let failed = false
      for (let idx = 0; idx < stripe.k + stripe.m; idx++) {
        if (valid.has(idx)) continue
        const slot = stripe.slots[idx]
        const salt = typeof slot.salt === 'string' ? b64uDecode(slot.salt) : slot.salt
        let ref
        if (slot.ref && typeof slot.ref === 'object' && typeof slot.ref.code === 'string') {
          ref = validateRefShape({ code: b64uDecode(slot.ref.code), key: b64uDecode(slot.ref.key), kind: slot.ref.kind, len: slot.ref.len, hash: b64uDecode(slot.ref.hash) })
        } else ref = validateRefShape(slot.ref)
        const state = concatBytes(salt, all.get(idx))
        verifyObjectState(ref, state)
        try {
          await transport.putImmutable(ref, encodeParams(ref.kind, state), state, signal)
          await transport.get(ref, signal)
          repaired.push(refKey(ref))
        } catch {
          failed = true
        }
      }
      if (failed) unrecoverable.push(si)
    }
    return { repaired, unrecoverable, status: unrecoverable.length ? 'DEGRADED' : 'VERIFIED' }
  }

  // ---- export / import (opaque ciphertext backup) ------------------------
  exportBundle(mediaId, options = {}) {
    const id = mediaId instanceof Uint8Array ? bytesToHex(mediaId) : String(mediaId)
    const desc = this._getDescriptor(id) || (options.record ? this._resolveDescriptor(options.record, { requireContext: false }) : null)
    let refs = []
    if (desc) {
      refs.push(desc.manifest)
      const manifestState = this._cachedObject(desc.manifest)
      if (manifestState) {
        try {
          const plain = desc.mode === 'private'
            ? decryptObject({ key: deriveKey(desc.dek, desc.mediaId, INFO.manifest), ctx: this._context(desc), kind: 'manifest', index: 0, ciphertext: manifestState, plaintextLen: desc.manifest.len - 16 })
            : manifestState
          const manifest = parseManifest(plain)
          if (manifest.thumbnail) refs.push(manifest.thumbnail.ref)
          for (const s of manifest.stripes) for (const slot of s.slots) refs.push(slot.ref)
        } catch {
          throw new MediaError('CORRUPT', 'Cannot read manifest for export')
        }
      }
    }
    const items = []
    const missing = []
    for (const ref of refs) {
      const state = this._cachedObject(ref)
      if (!state) {
        missing.push(refKey(ref))
        continue
      }
      items.push({ ...refJson(ref), state: b64uEncode(state) })
    }
    const pkg = {
      v: 1,
      code: WASM_CODE_HASH_HEX,
      createdAt: this.now(),
      items,
      ...(options.includePublicDescriptor && desc && desc.mode === 'public' ? { descriptor: b64uEncode(textEnc.encode(JSON.stringify(descToJson(desc)))) } : {}),
    }
    const bytes = textEnc.encode(JSON.stringify(pkg))
    return { bytes, json: pkg, missing }
  }

  importBundle(bytes) {
    const raw = bytes instanceof Uint8Array ? bytes : textEnc.encode(String(bytes))
    if (raw.length > 600 * 1024 * 1024) throw new MediaError('TOO_LARGE', 'Backup exceeds size limit')
    let pkg
    try {
      pkg = JSON.parse(textDec.decode(raw))
    } catch {
      throw new MediaError('CORRUPT', 'Backup is not valid JSON')
    }
    if (!pkg || pkg.v !== 1 || pkg.code !== WASM_CODE_HASH_HEX || !Array.isArray(pkg.items))
      throw new MediaError('UNSUPPORTED', 'Unsupported backup format')
    const allowed = ['code', 'createdAt', 'descriptor', 'items', 'v']
    if (Object.keys(pkg).some((k) => !allowed.includes(k))) throw new MediaError('INVALID', 'Unexpected backup fields')
    if (pkg.items.length > 1000) throw new MediaError('TOO_LARGE', 'Too many backup items')
    let imported = 0
    let bytesTotal = 0
    for (const item of pkg.items) {
      if (!item || typeof item !== 'object') throw new MediaError('INVALID', 'Invalid backup item')
      const keys = Object.keys(item).sort().join(',')
      if (keys !== 'code,hash,key,kind,len,state') throw new MediaError('INVALID', 'Unexpected backup item fields')
      const ref = validateRefShape({
        code: b64uDecode(item.code),
        key: b64uDecode(item.key),
        kind: item.kind,
        len: item.len,
        hash: b64uDecode(item.hash),
      })
      if (!eqBytes(ref.code, WASM_CODE_HASH)) throw new MediaError('UNSUPPORTED', 'Unapproved backup code')
      const state = b64uDecode(item.state)
      verifyObjectState(ref, state)
      bytesTotal += state.length
      if (bytesTotal > 512 * 1024 * 1024) throw new MediaError('TOO_LARGE', 'Backup state exceeds limit')
      this._cacheObject(ref, state)
      imported++
    }
    return { imported, bytes: bytesTotal }
  }

  async describe(record, options = {}) {
    const desc = this._resolveDescriptor(record, { requireContext: false, ...options })
    try {
      const { manifest } = await this._loadManifest(desc)
      return {
        descriptor: desc,
        manifest: { ...manifest, mediaId: b64uEncode(manifest.mediaId), fileHash: b64uEncode(manifest.fileHash) },
        reference: encodeReference(desc),
      }
    } catch (e) {
      return { descriptor: desc, manifest: null, error: e?.code || 'INVALID', reference: encodeReference(desc) }
    }
  }
}

function equalBytes(a, b) {
  if (!a || !b || a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}
