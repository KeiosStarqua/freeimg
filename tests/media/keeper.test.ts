import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  FreeMedia,
  MemoryMediaTransport,
  MemoryStore,
  bytesToHex,
  refKey,
} from '../../packages/media/src/index.ts'
import { Keeper } from '../../packages/media/src/keeper.ts'
import { FileStore } from '../../packages/media/src/store-file.ts'

const pattern = (n: number, seed = 1) => {
  const out = new Uint8Array(n)
  let x = seed >>> 0
  for (let i = 0; i < n; i++) {
    x = (x * 1664525 + 1013904223) >>> 0
    out[i] = x >>> 24
  }
  return out
}
const ctx = { conversationId: 'fimgur', authorId: 'a'.repeat(64), epoch: 0 }
const noSleep = { sleepFn: async () => {} }
const image = (bytes: Uint8Array) => ({
  name: 'photo.png',
  mime: 'image/png',
  bytes,
  width: 640,
  height: 480,
})

async function uploadPublic(fm: FreeMedia, bytes: Uint8Array) {
  const job = await fm.prepare(image(bytes), { mode: 'public', ...ctx })
  const reference = await fm.upload(job.jobId)
  return { job, reference }
}

test('keeper tracks, lists, probes and persists health; missing shard degrades and repairs', async () => {
  const transport = new MemoryMediaTransport()
  const uploader = new FreeMedia({ transport, retryAttempts: 1, retryBaseMs: 0, ...noSleep })
  const bytes = pattern(20_000, 3)
  const { reference } = await uploadPublic(uploader, bytes)

  const remoteStore = new MemoryStore()
  const remote = new FreeMedia({ transport, store: remoteStore, retryAttempts: 1, retryBaseMs: 0, ...noSleep })
  const keeper = new Keeper({ fm: remote, store: remoteStore })

  const tracked = await keeper.track(reference, { label: 'holiday', tags: ['travel', 'png'] })
  assert.equal(tracked.label, 'holiday')
  assert.deepEqual(tracked.tags, ['travel', 'png'])
  assert.ok(tracked.objectCount >= 3)
  const listed = keeper.list()
  assert.equal(listed.length, 1)
  assert.equal(listed[0].mediaId, tracked.mediaId)
  assert.equal(listed[0].lastStatus, null)
  assert.equal(listed[0].reference, undefined)

  const info = await remote.describe(reference, { requireContext: false })
  const shardRefs = info.manifest.stripes.flatMap((s: any) => s.slots.map((slot: any) => slot.ref))
  assert.equal(shardRefs.length, 2)
  const healthy = await keeper.check()
  assert.equal(healthy.total, 1)
  assert.equal(healthy.items[0].status, 'VERIFIED')
  assert.equal(healthy.summary.VERIFIED, 1)
  assert.equal(healthy.items[0].shardHealth.missingShards, 0)
  assert.equal(keeper.list()[0].lastStatus, 'VERIFIED')
  assert.ok(remoteStore.get('keeper:last-check'))

  transport.lose(shardRefs[0])
  // Ensure the missing shard is not served from the keeper's local cache.
  remoteStore.delete('obj:' + refKey(shardRefs[0]))
  remoteStore.delete('meta:' + refKey(shardRefs[0]))
  const degraded = await keeper.check()
  assert.equal(degraded.items[0].status, 'DEGRADED')
  assert.equal(degraded.summary.DEGRADED, 1)
  assert.equal(degraded.items[0].shardHealth.missingShards, 1)
  assert.equal(degraded.items[0].stripes[0].recoverable, true)

  const repaired = await keeper.repair()
  assert.equal(repaired.total, 1)
  assert.equal(repaired.items[0].status, 'VERIFIED')
  assert.ok(repaired.items[0].repaired.length >= 1)
  assert.equal(repaired.summary.repairedObjects >= 1, true)

  const after = await keeper.check()
  assert.equal(after.items[0].status, 'VERIFIED')
  const viewer = new FreeMedia({ transport, retryAttempts: 1, retryBaseMs: 0, ...noSleep })
  const out = await viewer.download(reference, ctx)
  assert.deepEqual(out.bytes, bytes)
})

test('keeper check isolates MANIFEST_UNAVAILABLE items without aborting the report', async () => {
  const transport = new MemoryMediaTransport()
  const uploader = new FreeMedia({ transport, retryAttempts: 1, retryBaseMs: 0, ...noSleep })
  const a = await uploadPublic(uploader, pattern(10_000, 4))
  const b = await uploadPublic(uploader, pattern(12_000, 5))

  const store = new MemoryStore()
  const remote = new FreeMedia({ transport, store, retryAttempts: 1, retryBaseMs: 0, ...noSleep })
  const keeper = new Keeper({ fm: remote, store })
  await keeper.track(a.reference, { label: 'healthy' })
  const bTracked = await keeper.track(b.reference, { label: 'broken' })
  const bInfo = await remote.describe(b.reference, { requireContext: false })
  transport.lose(bInfo.descriptor.manifest)
  store.delete('obj:' + refKey(bInfo.descriptor.manifest))
  store.delete('meta:' + refKey(bInfo.descriptor.manifest))

  const report = await keeper.check()
  assert.equal(report.total, 2)
  const byId = new Map(report.items.map((i: any) => [i.mediaId, i]))
  assert.equal(byId.get(bytesToHex(a.job.mediaId))?.status, 'VERIFIED')
  assert.equal(byId.get(bTracked.mediaId)?.status, 'MANIFEST_UNAVAILABLE')
  assert.equal(report.summary.VERIFIED, 1)
  assert.equal(report.summary.MANIFEST_UNAVAILABLE, 1)
})

test('keeper backup copies store safely and writes a checksummed manifest', async () => {
  const stateDir = mkdtempSync(join(tmpdir(), 'freeimg-keeper-state-'))
  const destDir = mkdtempSync(join(tmpdir(), 'freeimg-keeper-backup-'))
  try {
    const transport = new MemoryMediaTransport()
    const store = new FileStore(stateDir)
    const fm = new FreeMedia({ transport, store, retryAttempts: 1, retryBaseMs: 0, ...noSleep })
    const { reference } = await uploadPublic(fm, pattern(15_000, 7))
    const keeper = new Keeper({ fm, store })
    const tracked = await keeper.track(reference, { label: 'archive' })
    const result = await keeper.backup(destDir)
    assert.equal(result.tracked, 1)
    assert.ok(result.files > 0)
    assert.equal(result.checksum.length, 64)
    assert.ok(existsSync(join(destDir, 'keeper-backup.json')))
    const manifest = JSON.parse(readFileSync(join(destDir, 'keeper-backup.json'), 'utf8'))
    assert.equal(manifest.v, 1)
    assert.equal(manifest.tracked[0].mediaId, tracked.mediaId)
    assert.equal(manifest.checksum, result.checksum)
    for (const file of manifest.files) {
      assert.ok(existsSync(join(destDir, file.file)), `missing backup file ${file.file}`)
    }
    assert.ok(manifest.files.some((f: any) => f.key === 'keeper:media:' + tracked.mediaId))
    assert.ok(manifest.files.some((f: any) => f.key.startsWith('pin:')))
  } finally {
    rmSync(stateDir, { recursive: true, force: true })
    rmSync(destDir, { recursive: true, force: true })
  }
})
