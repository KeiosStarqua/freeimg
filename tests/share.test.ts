import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FreeMedia,
  MemoryMediaTransport,
  encodeReference,
  MediaError,
} from '../packages/media/src/index.ts'
import {
  FREEIMG_CONTEXT,
  uploadPublicImage,
  shareUrl,
  encodeShareToken,
  decodeShareToken,
  parseShareInput,
  parseFreeimgRoute,
  postRef,
  collectionRef,
  socialMediaContext,
  stableUrl,
  imageId,
  randomImageId,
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
  const got = await reader.download(parseShareInput(url), FREEIMG_CONTEXT)
  assert.deepEqual(got.bytes, img.bytes)
  const thumb = await reader.thumbnail(parseShareInput(url), FREEIMG_CONTEXT)
  assert.deepEqual(thumb.bytes, img.thumbnail.bytes)
  await assert.rejects(() => reader.download(out.reference, { ...FREEIMG_CONTEXT, authorId: 'other' }), /author/i)
})

test('uploadPublicImage publishes with PUT only and no readback GET', async () => {
  const base = new MemoryMediaTransport()
  const calls: string[] = []
  const transport = {
    async putImmutable(ref: any, params: Uint8Array, state: Uint8Array) {
      calls.push('put')
      return base.putImmutable(ref, params, state)
    },
    async get(ref: any, signal?: AbortSignal) {
      calls.push('get')
      return base.get(ref, signal)
    },
  }
  const fm = new FreeMedia({ transport, retryAttempts: 1, sleepFn: async () => {} })
  const img = {
    name: 'photo.webp',
    mime: 'image/webp',
    bytes: pattern(70_000, 17),
    width: 800,
    height: 600,
    thumbnail: { bytes: pattern(900, 19), mime: 'image/webp', width: 160, height: 120 },
  }
  const out = await uploadPublicImage(fm, img)
  assert.ok(calls.length > 0)
  assert.ok(calls.every((c) => c === 'put'))
  const reader = new FreeMedia({ transport: base, retryAttempts: 1, sleepFn: async () => {} })
  const got = await reader.download(out.reference, FREEIMG_CONTEXT)
  assert.deepEqual(got.bytes, img.bytes)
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

test('stable social routes parse and roundtrip without breaking legacy share links', async () => {
  const author = 'a'.repeat(64)
  const base = 'http://127.0.0.1:8789/'
  assert.equal(postRef(author, 'post-1'), author + ':post-1')
  assert.equal(collectionRef(author, 'faves'), author + ':faves')
  const routes = [
    { name: 'post' as const, authorId: author, postId: 'post-1' },
    { name: 'identity' as const, identityId: author },
    { name: 'tag' as const, tag: 'nature' },
    { name: 'collection' as const, owner: author, collectionId: 'faves' },
    { name: 'search' as const, query: 'mountain photos' },
    { name: 'following' as const },
    { name: 'trending' as const },
  ]
  for (const route of routes) {
    const url = stableUrl(route, base)
    assert.deepEqual(parseFreeimgRoute(url), route, url)
  }
  // Media route accepts the same public share token as legacy #i=.
  const transport = new MemoryMediaTransport()
  const fm = new FreeMedia({ transport, retryAttempts: 1, sleepFn: async () => {} })
  const out = await uploadPublicImage(fm, {
    name: 'photo.webp',
    mime: 'image/webp',
    bytes: pattern(2000, 3),
    width: 40,
    height: 30,
  })
  const mediaUrl = stableUrl({ name: 'media', token: out.shareToken }, base)
  const parsed = parseFreeimgRoute(mediaUrl)
  assert.deepEqual(parsed, { name: 'media', token: out.shareToken })
  assert.deepEqual(parseShareInput(urlFrom(parsed)), out.reference)
  assert.throws(() => parseFreeimgRoute(base + '#/i/not-a-token'), /share token/i)
  function urlFrom(route: any) {
    return base + '#i=' + route.token
  }
  // Invalid composite refs are rejected.
  assert.throws(() => stableUrl({ name: 'post', authorId: 'bad', postId: 'p' }), /author/i)
  assert.throws(() => parseFreeimgRoute(base + '#/u/' + 'f'.repeat(63)), /identity/i)
  assert.deepEqual(socialMediaContext(author), { conversationId: 'fimgur', authorId: author, epoch: 0 })
})

test('image IDs are Imgur-style 7-character base62 names', () => {
  const legacy = 'ZGVmYXVsdC1wb3N0'
  assert.match(imageId(legacy), /^[0-9A-Za-z]{7}$/)
  assert.equal(imageId(legacy), imageId(legacy))
  assert.notEqual(imageId(legacy), imageId('another-post'))
  assert.equal(imageId('6YpF2ad'), '6YpF2ad')
  const fresh = randomImageId()
  assert.match(fresh, /^[0-9A-Za-z]{7}$/)
  assert.equal(imageId(fresh), fresh)
})
