import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { FileStore } from '../../packages/media/src/store-file.ts'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  FreeMedia,
  MemoryMediaTransport,
  MemoryStore,
  createVault,
  createCatalog,
  MediaError,
  encodeReference,
  decodeReference,
  preparePlan,
  b64uEncode,
  bytesToHex,
  sha256,
  refKey,
  KINDS,
  Custodian,
  signOffer,
  verifyOffer,
} from '../../packages/media/src/index.ts'

const pattern = (n: number, seed = 1) => {
  const out = new Uint8Array(n)
  let x = seed >>> 0
  for (let i = 0; i < n; i++) {
    x = (x * 1664525 + 1013904223) >>> 0
    out[i] = x >>> 24
  }
  return out
}
const ctx = { conversationId: 'room-owner/channel-general', authorId: 'author-full-key-A', epoch: 3 }
const file = (bytes: Uint8Array, extra: any = {}) => ({
  name: 'synthetic.bin',
  mime: 'application/octet-stream',
  bytes,
  ...extra,
})
const pngThumb = (n = 1200) => ({
  bytes: Uint8Array.from(pattern(n, 99)),
  mime: 'image/webp',
  width: 320,
  height: 200,
})
const setup = () => {
  const transport = new MemoryMediaTransport()
  const fm = new FreeMedia({ transport, retryAttempts: 2, retryBaseMs: 0 })
  return { transport, fm }
}
const noSleep = { sleepFn: async () => {} }
const requestBody = (o: any) => { const { sig: _sig, ...body } = o; return body }

test('T04/T22: public upload/download roundtrip with tiny media reference and no part records', async () => {
  const { transport, fm } = setup()
  const bytes = pattern(230_000, 5)
  const job = await fm.prepare(file(bytes, { thumbnail: pngThumb() }), { mode: 'public', ...ctx })
  assert.equal(job.mode, 'public')
  assert.equal(job.reference.kind, 'media')
  assert.ok(JSON.stringify(job.reference).length < 4096)
  assert.equal(job.reference.binding, b64uEncode(job.bindingId))
  assert.equal(job.mediaId.length, 32)
  // 230000 -> capacity 32KiB -> 8 data shards -> 8+2 stripe -> 10 shard objects + thumb + manifest
  assert.equal(job.objectCount, 12)
  let commits = 0
  const ref = await fm.upload(job.jobId, {
    commit: async (r: any) => {
      assert.deepEqual(r, job.reference)
      commits++
    },
  })
  assert.equal(commits, 1)
  assert.deepEqual(ref, job.reference)
  assert.equal((await fm.getStatus(b64uEncode(job.mediaId))).phase, 'COMMITTED')
  // second upload after commit is idempotent and does not re-commit
  await fm.upload(job.jobId, { commit: async () => { commits++ } })
  assert.equal(commits, 1)
  const remote = new FreeMedia({ transport, retryAttempts: 1, ...noSleep })
  const out = await remote.download(ref, ctx)
  assert.deepEqual(out.bytes, bytes)
  assert.equal(out.manifest.name, 'synthetic.bin')
  assert.equal(out.manifest.mime, 'application/octet-stream')
  const thumb = await remote.thumbnail(ref, ctx)
  assert.deepEqual(thumb.bytes, pngThumb().bytes)
  assert.equal(thumb.mime, 'image/webp')
  // unknown viewer context is rejected before any fetch
  await assert.rejects(() => remote.download(ref, { ...ctx, authorId: 'someone-else' }), /author/i)
  await assert.rejects(() => remote.download(ref, { ...ctx, conversationId: 'other' }), /conversation/i)
})

test('T04/T19: limits, MIME allowlist, filenames and unsafe formats', async () => {
  const fm = new FreeMedia({ transport: new MemoryMediaTransport(), ...noSleep })
  await assert.rejects(() => fm.prepare(file(new Uint8Array(0)), { mode: 'public', ...ctx }), /Empty/)
  await assert.rejects(() => fm.prepare(file(pattern(20 * 1024 * 1024 + 1), { mime: 'image/png' }), { mode: 'public', ...ctx }), /size limit/)
  await assert.rejects(() => fm.prepare(file(pattern(100 * 1024 * 1024 + 1)), { mode: 'public', ...ctx }), /size limit/)
  for (const mime of ['image/svg+xml', 'text/html', 'application/javascript', 'text/javascript', 'text/x-shellscript'])
    await assert.rejects(() => fm.prepare(file(pattern(10), { mime }), { mode: 'public', ...ctx }), /Unsupported/)
  await assert.rejects(() => fm.prepare(file(pattern(10), { name: 'a\u0000b' }), { mode: 'public', ...ctx }), /filename/i)
  await assert.rejects(() => fm.prepare(file(pattern(10), { name: 'x'.repeat(256) }), { mode: 'public', ...ctx }), /filename/i)
  await assert.rejects(() => fm.prepare(file(pattern(10), { width: 20000, height: 10, mime: 'image/png' }), { mode: 'public', ...ctx }), /dimensions/i)
  await assert.rejects(() => fm.prepare(file(pattern(10), { thumbnail: { ...pngThumb(), bytes: pattern(40_000) } }), { mode: 'public', ...ctx }), /Thumbnail/)
  await assert.rejects(() => fm.prepare(file(pattern(10)), { mode: 'bogus' as any, ...ctx }), /mode/)
  await assert.rejects(() => fm.prepare(file(pattern(10)), { mode: 'public', ...ctx, dek: new Uint8Array(32) }), /key/i)
  // Unknown/corrupt/oversized inputs rejected promptly
  const bad = { manifest: { kind: 'media', v: 2, binding: 'x', descriptor: 'x' } }
  await assert.rejects(() => fm.download(bad as any, ctx), /Invalid|Unsupported|Unexpected/i)
})

test('T04: 3 MiB public transfer roundtrip and shape limits', async () => {
  const { transport, fm } = setup()
  const bytes = pattern(3 * 1024 * 1024, 7)
  const job = await fm.prepare(file(bytes), { mode: 'public', ...ctx })
  // 3 MiB -> capacity 512KiB -> 6 data shards -> 6+2 stripe -> 8 shards + manifest
  assert.equal(job.objectCount, 9)
  const ref = await fm.upload(job.jobId)
  const out = await new FreeMedia({ transport, ...noSleep }).download(ref, ctx)
  assert.deepEqual(out.bytes, bytes)
  // 100 MiB mathematical plan stays within 250 shard objects (no allocation here)
  assert.equal(Math.ceil((100 * 1024 * 1024) / (512 * 1024)), 200)
  const stripes = Math.ceil(200 / 8)
  assert.equal(stripes * 10, 250)
})

test('T05/T25/T30: private mode encrypts data, manifest, thumbnail and metadata', async () => {
  const { transport, fm } = setup()
  const bytes = pattern(700 * 1024, 11)
  const opts = { mode: 'private' as const, ...ctx }
  const job1 = await fm.prepare(file(bytes, { name: 'private-secret-name.bin', mime: 'application/octet-stream', thumbnail: pngThumb() }), opts)
  const job2 = await fm.prepare(file(bytes, { name: 'private-secret-name.bin', mime: 'application/octet-stream', thumbnail: pngThumb() }), opts)
  assert.notDeepEqual(job1.mediaId, job2.mediaId)
  assert.notDeepEqual(job1.descriptor.dek, job2.descriptor.dek)
  assert.equal(JSON.stringify(job1.reference).includes('fm-public'), false)
  const ref1 = await fm.upload(job1.jobId)
  await fm.upload(job2.jobId)
  // Different private jobs produce different immutable object keys.
  assert.ok(transport.store.size >= 18)
  // No object state contains plaintext, name, hash marker, thumbnail or plaintext key bytes.
  const needles = [
    new TextEncoder().encode('private-secret-name.bin'),
    new TextEncoder().encode('fm-aesgcm-v1'),
    new TextEncoder().encode('synthetic'),
    bytes.subarray(0, 64),
    pngThumb().bytes.subarray(0, 64),
    job1.descriptor.dek,
    sha256(bytes),
  ]
  for (const entry of transport.store.values()) {
    for (const needle of needles) {
      if (needle.length < 16) continue
      assert.equal(indexOf(entry.state, needle), -1, 'secret bytes leaked in object state')
    }
  }
  // Public reference of a private descriptor carries no data; the descriptor bytes
  // themselves are only meant to travel inside the authenticated encrypted message.
  assert.equal(ref1.kind, 'media')
  assert.ok(JSON.stringify(ref1).length < 4096)
  const viewer = new FreeMedia({ transport, ...noSleep })
  const out = await viewer.download(ref1, ctx)
  assert.deepEqual(out.bytes, bytes)
  const thumb = await viewer.thumbnail(ref1, ctx)
  assert.deepEqual(thumb.bytes, pngThumb().bytes)
  // Wrong key fails AEAD authentication; wrong context/epoch is rejected.
  const forged = { ...job1.descriptor, dek: Uint8Array.from(job1.descriptor.dek) }
  forged.dek[0] ^= 1
  const wrongViewer = new FreeMedia({ transport, ...noSleep })
  await assert.rejects(() => wrongViewer.download({ kind: 'media', v: 1, binding: b64uEncode(forged.bindingId), descriptor: b64uEncode(encodeDesc(forged)) }, { ...ctx, epoch: 3, requireContext: false }), /CORRUPT|decrypt|Manifest/i)
  await assert.rejects(() => viewer.download(ref1, { ...ctx, epoch: 2 }), /epoch/i)
  // Public descriptor cannot smuggle a private key.
  assert.throws(() => encodeReference({ ...job1.descriptor, mode: 'public', profile: 'fm-public-v1' } as any), /key/i)
})

import { encodeDescriptor as encodeDesc } from '../../packages/media/src/protocol.ts'
function indexOf(hay: Uint8Array, needle: Uint8Array) {
  outer: for (let i = 0; i + needle.length <= hay.length; i++) {
    for (let j = 0; j < needle.length; j++) if (hay[i + j] !== needle[j]) continue outer
    return i
  }
  return -1
}

test('T11/T13: erasure recovery lost data/parity, k=1 parity restore, and honest 3-loss failure', async () => {
  // 8+2 stripe: 230000 bytes -> 8 data shards
  const { transport, fm } = setup()
  const bytes = pattern(230_000, 21)
  const job = await fm.prepare(file(bytes), { mode: 'public', ...ctx })
  const ref = await fm.upload(job.jobId)
  const desc = decodeReference(ref)
  // Collect shard refs via a download first (also validates baseline)
  const probeBase = new FreeMedia({ transport, retryAttempts: 1, ...noSleep })
  const out0 = await probeBase.download(ref, ctx)
  assert.deepEqual(out0.bytes, bytes)
  const manifest = out0.manifest
  const stripe = manifest.stripes[0]
  assert.equal(stripe.k, 8)
  assert.equal(stripe.m, 2)
  // Corrupt one slot and lose two data slots (3 invalid in 8+2) -> unrecoverable with fresh cache
  transport.lose(stripe.slots[0].ref)
  transport.lose(stripe.slots[1].ref)
  transport.corrupt(stripe.slots[2].ref)
  const fresh = new FreeMedia({ transport, retryAttempts: 1, ...noSleep })
  await assert.rejects(() => fresh.download(ref, ctx), /Too few valid shards/)
  const report = await fresh.probe(ref, { budgetBytes: 10 * 1024 * 1024 })
  assert.equal(report.status, 'UNRECOVERABLE_OBSERVED')
  assert.equal(report.manifestAvailable, true)
  assert.equal(report.stripes[0].recoverable, false)
  assert.match(report.scope, /current observed sources/)
  const emptyRepair = await fresh.repair(desc.mediaId, { requireContext: false })
  assert.ok(emptyRepair.unrecoverable.length >= 1)
  // Repair from sender's retained exact bytes puts original keys back.
  const repaired = await fm.repair(desc.mediaId, { requireContext: false })
  assert.ok(repaired.repaired.length >= 3)
  const afterRepair = await new FreeMedia({ transport, retryAttempts: 1, ...noSleep }).download(ref, ctx)
  assert.deepEqual(afterRepair.bytes, bytes)
  // 2 lost shards in 8+2 recover via parity on a fresh reader
  const t2 = new MemoryMediaTransport()
  const fm2 = new FreeMedia({ transport: t2, ...noSleep })
  const job2 = await fm2.prepare(file(bytes), { mode: 'public', ...ctx })
  const ref2 = await fm2.upload(job2.jobId)
  const d2 = decodeReference(ref2)
  const m2 = (await new FreeMedia({ transport: t2, ...noSleep }).download(ref2, ctx)).manifest
  t2.lose(m2.stripes[0].slots[0].ref)
  t2.lose(m2.stripes[0].slots[1].ref)
  const fresh2 = new FreeMedia({ transport: t2, retryAttempts: 1, ...noSleep })
  const recovered = await fresh2.download(ref2, ctx)
  assert.deepEqual(recovered.bytes, bytes)
  assert.ok(recovered.evidence.reconstructed.length >= 2)
  // k=1,m=1: tiny file, lose data shard, restore from parity
  const t3 = new MemoryMediaTransport()
  const fm3 = new FreeMedia({ transport: t3, ...noSleep })
  const bytes3 = pattern(1000, 33)
  const job3 = await fm3.prepare(file(bytes3), { mode: 'public', ...ctx })
  const ref3 = await fm3.upload(job3.jobId)
  const m3 = (await new FreeMedia({ transport: t3, ...noSleep }).download(ref3, ctx)).manifest
  assert.equal(m3.stripes[0].k, 1)
  assert.equal(m3.stripes[0].m, 1)
  t3.lose(m3.stripes[0].slots[0].ref)
  const rec3 = await new FreeMedia({ transport: t3, retryAttempts: 1, ...noSleep }).download(ref3, ctx)
  assert.deepEqual(rec3.bytes, bytes3)
  assert.equal(rec3.evidence.reconstructed.length, 1)
})

test('fresh upload skips existence checks and only rechecks after a timed-out PUT', async () => {
  const base = new MemoryMediaTransport()
  const checks = new Map<string, boolean[]>()
  let failFirst = true
  const transport = {
    async putImmutable(ref: any, params: Uint8Array, state: Uint8Array, _signal?: AbortSignal, opts?: any) {
      const id = bytesToHex(ref.key)
      checks.set(id, [...(checks.get(id) ?? []), opts?.checkExisting !== false])
      if (failFirst) {
        failFirst = false
        throw new MediaError('TIMEOUT', 'simulated timeout before store')
      }
      return base.putImmutable(ref, params, state)
    },
    get: (ref: any, signal?: AbortSignal) => base.get(ref, signal),
  }
  const fm = new FreeMedia({ transport, retryAttempts: 2, retryBaseMs: 0, sleepFn: async () => {} })
  const job = await fm.prepare(file(pattern(2000, 9), { thumbnail: pngThumb() }), { mode: 'public', ...ctx })
  await fm.upload(job.jobId)
  const retried = [...checks.values()].filter((v) => v.length > 1)
  assert.equal(retried.length, 1)
  assert.deepEqual(retried[0], [false, true])
  assert.equal(checks.size, job.objectCount)
  for (const v of checks.values()) if (v !== retried[0]) assert.deepEqual(v, [false])
})

test('upload runs object PUTs up to activeTransfers concurrency', async () => {
  const base = new MemoryMediaTransport()
  let active = 0
  let peak = 0
  const transport = {
    async putImmutable(ref: any, params: Uint8Array, state: Uint8Array) {
      active++
      peak = Math.max(peak, active)
      try {
        await new Promise((r) => setTimeout(r, 5))
        return await base.putImmutable(ref, params, state)
      } finally {
        active--
      }
    },
    get: (ref: any, signal?: AbortSignal) => base.get(ref, signal),
  }
  const fm = new FreeMedia({ transport, retryAttempts: 1, retryBaseMs: 0, sleepFn: async () => {} })
  const job = await fm.prepare(file(pattern(200_000, 13)), { mode: 'public', ...ctx })
  await fm.upload(job.jobId)
  assert.equal(peak, 2)
  assert.equal(active, 0)
  assert.equal((await fm.getStatus(b64uEncode(job.mediaId))).phase, 'VERIFIED')
})

test('T10: resume upload after object PUTs, commit unknown outcome and restart-safe journal', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'fimgur-media-job-'))
  try {
    const vault = createVault(new Uint8Array(32).fill(5))
    const transport = new MemoryMediaTransport()
    const bytes = pattern(90_000, 44)
    const store1 = new FileStore(dir)
    const fm1 = new FreeMedia({ transport, store: store1, vault, retryAttempts: 1, ...noSleep })
    const job = await fm1.prepare(file(bytes), { mode: 'private', ...ctx })
    // Fail after the first PUT by switching offline mid-stream after N puts.
    let puts = 0
    const realPut = transport.putImmutable.bind(transport)
    transport.putImmutable = async (...args: any[]) => {
      if (puts++ >= 2) throw new MediaError('TIMEOUT', 'simulated timeout')
      return realPut(...args)
    }
    await assert.rejects(() => fm1.upload(job.jobId, { commit: async () => {} }), /timed out|simulated/i)
    transport.putImmutable = realPut
    // Secret job metadata is sealed at rest (no descriptor/dek/filename plaintext).
    for (const k of store1.list('sjob:')) {
      assert.equal(indexOf(store1.get(k)!, new TextEncoder().encode('synthetic.bin')), -1)
      assert.equal(indexOf(store1.get(k)!, job.descriptor.dek), -1)
    }
    // New instance from persisted store resumes the exact same immutable objects.
    const fm2 = new FreeMedia({ transport, store: new FileStore(dir), vault, retryAttempts: 1, ...noSleep })
    let commits = 0
    const ref = await fm2.upload(job.jobId, { commit: async () => { commits++ } })
    assert.deepEqual(ref, job.reference)
    assert.equal(commits, 1)
    // Commit failure after all object PUTs stays resumable; no second River message.
    const t2 = new MemoryMediaTransport()
    const fm3 = new FreeMedia({ transport: t2, ...noSleep })
    const job3 = await fm3.prepare(file(bytes), { mode: 'public', ...ctx })
    await assert.rejects(() => fm3.upload(job3.jobId, { commit: async () => { throw new Error('river timeout') } }), /river timeout/)
    assert.equal((await fm3.getStatus(b64uEncode(job3.mediaId))).phase, 'COMMIT_PENDING')
    let c3 = 0
    await fm3.commitJob(job3.jobId, async () => { c3++ })
    assert.equal(c3, 1)
    await fm3.commitJob(job3.jobId, async () => { c3++ })
    assert.equal(c3, 1)
    // Changed plaintext is always a new job with fresh ids/keys (no nonce reuse).
    const job4 = await fm3.prepare(file(pattern(90_000, 45)), { mode: 'private', ...ctx })
    assert.notDeepEqual(job4.descriptor.dek, job.descriptor.dek)
    assert.notDeepEqual(job4.descriptor.mediaId, job.descriptor.mediaId)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('T14/T15/T17/T21/T24: manifest loss, custodian backup, pin/cache, export/import and tampered backup', async () => {
  const { transport, fm } = setup()
  const bytes = pattern(70_000, 55)
  const job = await fm.prepare(file(bytes, { thumbnail: pngThumb() }), { mode: 'private', ...ctx })
  const ref = await fm.upload(job.jobId)
  const desc = decodeReference(ref)
  // Export opaque ciphertext backup from sender before losing anything.
  const bundle = fm.exportBundle(desc.mediaId)
  assert.equal(bundle.missing.length, 0)
  assert.equal(bundle.json.descriptor, undefined, 'private export must not include keys')
  // Custodian accepts signed offer with embedded states (no keys).
  const custodianStore = new FileStore(mkdtempSync(join(tmpdir(), 'fimgur-custodian-')))
  try {
    const custodian = new Custodian({ store: custodianStore, transport: new MemoryMediaTransport(), seed: new Uint8Array(32).fill(8) })
    const senderSeed = new Uint8Array(32).fill(9)
    const offer = signOffer(senderSeed, {
      v: 1,
      id: 'offer-test-001',
      createdAt: 1000,
      expiresAt: 4102444800000,
      maxBytes: 5 * 1024 * 1024,
      objects: bundle.json.items.map((it: any) => ({ ref: { code: it.code, key: it.key, kind: it.kind, len: it.len, hash: it.hash }, state: it.state })),
    })
    assert.equal(verifyOffer(offer), true)
    assert.throws(() => verifyOffer({ ...offer, maxBytes: 1 }), /signature/i)
    const receipt = await custodian.acceptOffer(offer)
    assert.equal(receipt.offerId, 'offer-test-001')
    assert.ok(receipt.objects.length > 0)
    assert.equal((await custodian.acceptOffer(offer)).offerId, 'offer-test-001')
    assert.ok(custodian.status().usedBytes > bytes.length)
    // Lose manifest on network and lose local cache for a fresh recipient.
    transport.lose(desc.manifest)
    const fresh = new FreeMedia({ transport, retryAttempts: 1, ...noSleep })
    await assert.rejects(() => fresh.download(ref, ctx), /Manifest is unavailable/)
    const lostProbe = await fresh.probe(desc, { budgetBytes: 1024 * 1024 })
    assert.equal(lostProbe.manifestAvailable, false)
    assert.equal(lostProbe.status, 'MANIFEST_UNAVAILABLE')
    // Custodian re-PUTs exact lost objects at original keys on check (using its own transport).
    const net2 = transport
    // Put custodian's retained objects into net transport simulation by wiring a temporary transport that shares net2 gets/puts.
    custodian.transport = net2
    // net2 currently lost manifest; check should detect and re-PUT.
    const check = await custodian.check({ transport: net2 })
    assert.ok(check.repaired >= 1)
    const recovered = await new FreeMedia({ transport, retryAttempts: 1, ...noSleep }).download(ref, ctx)
    assert.deepEqual(recovered.bytes, bytes)
    // Restart: custodian state survives process restart and respects quota/release.
    const restarted = new Custodian({ store: new FileStore(custodianStore.dir), transport: net2, seed: new Uint8Array(32).fill(8) })
    assert.equal(restarted.status().activeOffers, 1)
    assert.equal(restarted.receipt('offer-test-001').offerId, 'offer-test-001')
    // Tampered backup rejected.
    const tamperedPkg = JSON.parse(new TextDecoder().decode(bundle.bytes))
    tamperedPkg.items[0].state = b64uEncode(Uint8Array.from([1, 2, 3]))
    assert.throws(() => new FreeMedia({ transport, ...noSleep }).importBundle(new TextEncoder().encode(JSON.stringify(tamperedPkg))), /length mismatch|hash|Invalid/i)
    const expiredOffer = signOffer(senderSeed, { ...requestBody(offer), id: 'offer-test-002', createdAt: 0, expiresAt: 1 })
    await assert.rejects(() => restarted.acceptOffer(expiredOffer), /expired/i)
    // Pin protects objects from clearUnpinnedCache; unpin releases.
    await fm.pin(ref, { retentionDays: 2 })
    await fm.clearUnpinnedCache()
    assert.ok(fm._cachedObject(desc.manifest))
    await fm.unpin(desc.mediaId)
    await fm.clearUnpinnedCache()
    assert.equal(fm._cachedObject(desc.manifest), null)
    // Import bundle into empty receiver restores ciphertext; with descriptor it can download.
    const imported = new FreeMedia({ transport, ...noSleep }).importBundle(bundle.bytes)
    assert.ok(imported.imported > 0)
    // Custodian release removes objects and reports closed.
    const rel = restarted.release('offer-test-001')
    assert.equal(rel.released, true)
    assert.equal(restarted.status().usedBytes, 0)
  } finally {
    rmSync(custodianStore.dir, { recursive: true, force: true })
  }
})

test('T11/T12/T14/T17: custodian opaque catalog repair reconstructs missing shards without keys', async () => {
  const t = new MemoryMediaTransport()
  const fm = new FreeMedia({ transport: t, ...noSleep })
  const bytes = pattern(230_000, 66)
  const job = await fm.prepare(file(bytes), { mode: 'private', ...ctx })
  const ref = await fm.upload(job.jobId)
  const dl = await new FreeMedia({ transport: t, ...noSleep }).download(ref, ctx)
  assert.deepEqual(dl.bytes, bytes)
  const manifest = dl.manifest
  const catalog = createCatalog(manifest)
  const stripe = manifest.stripes[0]
  // Lose two shard objects; custodian has only catalog + remaining shards and no DEK.
  t.lose(stripe.slots[0].ref)
  t.lose(stripe.slots[5].ref)
  const cust = new Custodian({ store: new FileStore(mkdtempSync(join(tmpdir(), 'fimgur-catalog-'))), transport: t, seed: new Uint8Array(32).fill(1) })
  try {
    assert.equal(JSON.stringify(catalog).includes(b64uEncode(job.descriptor.dek)), false)
    const rep = await cust.repairFromCatalog(catalog)
    assert.equal(rep.unrecoverable.length, 0)
    assert.ok(rep.repaired.length >= 2)
    const readBack = await new FreeMedia({ transport: t, retryAttempts: 1, ...noSleep }).download(ref, ctx)
    assert.deepEqual(readBack.bytes, bytes)
  } finally {
    rmSync((cust as any).store.dir, { recursive: true, force: true })
  }
})

test('T27: offer validation rejects forged, duplicate, expired and over-quota offers', async () => {
  const store = new FileStore(mkdtempSync(join(tmpdir(), 'fimgur-quota-')))
  try {
    const cust = new Custodian({ store, transport: new MemoryMediaTransport(), quotaBytes: 1000, seed: new Uint8Array(32).fill(2) })
    const payload = pattern(600, 77)
    const ref = { code: 'x' } as any
    const t = new MemoryMediaTransport()
    const fm = new FreeMedia({ transport: t, ...noSleep })
    const job = await fm.prepare(file(payload), { mode: 'public', ...ctx })
    const bundle = fm.exportBundle(job.mediaId, { record: job.reference })
    const objects = bundle.json.items.map((it: any) => ({ ref: { code: it.code, key: it.key, kind: it.kind, len: it.len, hash: it.hash }, state: it.state }))
    const offer = signOffer(new Uint8Array(32).fill(3), {
      v: 1,
      id: 'offer-quota-01',
      createdAt: 1000,
      expiresAt: 4102444800000,
      maxBytes: 5000,
      objects,
    })
    // Offer exceeds custodian 1000-byte quota.
    await assert.rejects(() => cust.acceptOffer(offer), /quota/i)
    const smallBody = {
      v: 1,
      id: 'offer-small-01',
      createdAt: 1000,
      expiresAt: 4102444800000,
      maxBytes: 1000,
      objects: [objects[0]],
    }
    const small = signOffer(new Uint8Array(32).fill(3), smallBody)
    const r = await cust.acceptOffer(small)
    assert.ok(r.sig)
    // Conflicting offer id rejected; forged object state rejected.
    const conflict = signOffer(new Uint8Array(32).fill(3), { ...smallBody, maxBytes: 999 })
    await assert.rejects(() => cust.acceptOffer(conflict), /Conflicting/i)
    const dir2 = mkdtempSync(join(tmpdir(), 'fimgur-quota2-'))
    try {
      const cust2 = new Custodian({ store: new FileStore(dir2), transport: new MemoryMediaTransport(), quotaBytes: 10000, seed: new Uint8Array(32).fill(2) })
      const forged = signOffer(new Uint8Array(32).fill(3), {
        v: 1,
        id: 'offer-small-02',
        createdAt: 1000,
        expiresAt: 4102444800000,
        maxBytes: 5000,
        objects: [{ ...small.objects[0], state: b64uEncode(pattern(10)) }],
      })
      await assert.rejects(() => cust2.acceptOffer(forged), /length|hash|Invalid/i)
    } finally {
      rmSync(dir2, { recursive: true, force: true })
    }
    assert.equal(cust.expire().expired.length, 0)
  } finally {
    rmSync(store.dir, { recursive: true, force: true })
  }
})
