import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FreeMedia,
  MemoryMediaTransport,
} from '../packages/media/src/index.ts'
import {
  encodeShareToken,
  socialMediaContext,
  uploadPublicImage,
} from '../packages/core/src/index.ts'
import {
  FreeimgSocial,
  MemorySocialTransport,
  generateKeyPair,
} from '../packages/protocol/src/index.ts'
import { loadFreeimgImage } from '../packages/embed/src/index.ts'

const pattern = (n: number, seed = 1) => {
  const out = new Uint8Array(n)
  let x = seed >>> 0
  for (let i = 0; i < n; i++) {
    x = (x * 1664525 + 1013904223) >>> 0
    out[i] = x >>> 24
  }
  return out
}

function uploadImage(transport: MemoryMediaTransport, context?: ReturnType<typeof socialMediaContext>) {
  const fm = new FreeMedia({ transport, retryAttempts: 1, sleepFn: async () => {} })
  const img = {
    name: 'photo.webp',
    mime: 'image/webp',
    bytes: pattern(70_000, 7),
    width: 800,
    height: 600,
    thumbnail: { bytes: pattern(900, 9), mime: 'image/webp', width: 160, height: 120 },
  }
  return { fm, img, run: () => uploadPublicImage(fm, img, context ? { context } : {}) }
}

test('loads a legacy #i= token on another website', async () => {
  const transport = new MemoryMediaTransport()
  const writer = uploadImage(transport)
  const out = await writer.run()
  const reader = new FreeMedia({ transport, retryAttempts: 1, sleepFn: async () => {} })
  const loaded = await loadFreeimgImage('http://127.0.0.1:7509/v1/contract/web/KEY/#i=' + out.shareToken, {
    media: reader,
  })
  assert.deepEqual(loaded.bytes, writer.img.bytes)
  assert.equal(loaded.mime, 'image/webp')
  assert.equal(loaded.width, 800)
  assert.equal(loaded.height, 600)
  assert.equal(loaded.size, writer.img.bytes.length)
  assert.match(loaded.url, /^blob:/)
  loaded.revoke()
  await assert.rejects(() => loadFreeimgImage('not-a-token', { media: reader }), Error)
})

test('loads a social post link and rejects missing or mismatched posts', async () => {
  const mediaTransport = new MemoryMediaTransport()
  const writer = uploadImage(mediaTransport)
  const alice = generateKeyPair()
  const out = await uploadPublicImage(
    writer.fm,
    writer.img,
    { context: socialMediaContext(alice.publicKeyHex) },
  )
  const socialTransport = new MemorySocialTransport()
  const social = new FreeimgSocial(socialTransport)
  const published = await social.publishPost(alice, {
    title: 'Mountain',
    description: '',
    tags: ['nature'],
    items: [{ reference: out.reference, kind: 'image', width: 800, height: 600 }],
    visibility: 'public',
  })
  const reader = new FreeMedia({ transport: mediaTransport, retryAttempts: 1, sleepFn: async () => {} })
  const link = 'http://127.0.0.1:7509/v1/contract/web/KEY/#/p/' + alice.publicKeyHex + ':' + published.postId
  const loaded = await loadFreeimgImage(link, { media: reader, social })
  assert.deepEqual(loaded.bytes, writer.img.bytes)
  assert.equal(loaded.width, 800)
  loaded.revoke()

  await assert.rejects(
    () => loadFreeimgImage('#/p/' + alice.publicKeyHex + ':missing1', { media: reader, social }),
    /not found/i,
  )
  const token = encodeShareToken(out.reference)
  await assert.rejects(() => loadFreeimgImage(token, { media: reader }), /author/i)
})
