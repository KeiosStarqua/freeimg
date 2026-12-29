import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FreeMedia,
  MemoryMediaTransport,
  encodeReference,
  MediaError,
} from '../packages/media/src/index.ts'
import {
  FIMGUR_CONTEXT,
  uploadPublicImage,
  shareUrl,
  encodeShareToken,
  decodeShareToken,
  parseShareInput,
} from '../packages/core/src/index.ts'

const pattern = (n: number, seed = 1) => {
  const out = new Uint8Array(n)
  let x = seed >>> 0
  for (let i = 0; i < n; i++) {
    x = (x * 1664525 + 1013904223) >>> 0
    out[i] = x >>> 24
  }
  return out
}

test('share tokens roundtrip and strict validation', async () => {
  const transport = new MemoryMediaTransport()
  const fm = new FreeMedia({ transport, retryAttempts: 1, sleepFn: async () => {} })
  const img = {
    name: 'photo.webp',
    mime: 'image/webp',
    bytes: pattern(70_000, 7),
    width: 800,
    height: 600,
    thumbnail: { bytes: pattern(900, 9), mime: 'image/webp', width: 160, height: 120 },
  }
  const out = await uploadPublicImage(fm, img)
  const url = shareUrl(out.reference, 'http://127.0.0.1:8789/')
  assert.match(url, /^http:\/\/127\.0\.0\.1:8789\/#i=/)
  assert.deepEqual(parseShareInput(url), out.reference)
  assert.deepEqual(parseShareInput('#i=' + out.shareToken), out.reference)
  assert.deepEqual(decodeShareToken(out.shareToken), out.reference)
  assert.throws(() => parseShareInput('not-a-token'), MediaError)
  assert.throws(() => decodeShareToken(out.shareToken.slice(0, -2) + 'AA'), MediaError)

  // Fresh client can verify and decode the shared reference.
  const reader = new FreeMedia({ transport, retryAttempts: 1, sleepFn: async () => {} })
  const got = await reader.download(parseShareInput(url), FIMGUR_CONTEXT)
  assert.deepEqual(got.bytes, img.bytes)
  const thumb = await reader.thumbnail(parseShareInput(url), FIMGUR_CONTEXT)
  assert.deepEqual(thumb.bytes, img.thumbnail.bytes)
  await assert.rejects(() => reader.download(out.reference, { ...FIMGUR_CONTEXT, authorId: 'other' }), /author/i)
})

test('share tokens reject private media references', async () => {
  const fm = new FreeMedia({ transport: new MemoryMediaTransport(), retryAttempts: 1, sleepFn: async () => {} })
  const job = await fm.prepare(
    { name: 'secret.webp', mime: 'image/webp', bytes: pattern(1000), width: 10, height: 10 },
    { mode: 'private', conversationId: 'fimgur', authorId: 'fimgur', epoch: 0 },
  )
  const reference = encodeReference(job.descriptor)
  assert.throws(() => encodeShareToken(reference), /public/i)
})
