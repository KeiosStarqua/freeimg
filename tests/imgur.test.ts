import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fetchImgurImage,
  parseImgurImageUrl,
} from '../apps/web/src/features/upload/imgur.ts'

test('parseImgurImageUrl accepts only direct https Imgur image URLs', () => {
  assert.equal(
    parseImgurImageUrl(' https://i.imgur.com/7MU7N0W.jpeg '),
    'https://i.imgur.com/7MU7N0W.jpeg',
  )
  assert.equal(
    parseImgurImageUrl('https://i.imgur.com/AbC_12.webp?size=large'),
    'https://i.imgur.com/AbC_12.webp',
  )
  for (const bad of [
    '',
    'https://imgur.com/7MU7N0W',
    'https://i.imgur.com/7MU7N0W',
    'https://i.imgur.com/7MU7N0W.svg',
    'https://i.imgur.com/7MU7N0W.jpeg/extra',
    'http://i.imgur.com/7MU7N0W.jpeg',
    'https://i.imgur.com.evil.example/7MU7N0W.jpeg',
    'https://evil.example/7MU7N0W.jpeg',
    'paste https://i.imgur.com/7MU7N0W.jpeg',
  ]) {
    assert.equal(parseImgurImageUrl(bad), null, bad)
  }
})

test('fetchImgurImage returns an image File and rejects invalid responses', async () => {
  const bytes = new Uint8Array([0xff, 0xd8, 0xff])
  const fakeFetch = (async (input: any) => {
    assert.equal(input, 'https://i.imgur.com/7MU7N0W.jpeg')
    return new Response(bytes, {
      status: 200,
      headers: { 'content-type': 'image/jpeg', 'content-length': String(bytes.length) },
    })
  }) as typeof fetch
  const file = await fetchImgurImage('https://i.imgur.com/7MU7N0W.jpeg', fakeFetch)
  assert.equal(file.name, '7MU7N0W.jpeg')
  assert.equal(file.type, 'image/jpeg')
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()), bytes)

  const htmlFetch = (async () =>
    new Response('<html></html>', {
      status: 200,
      headers: { 'content-type': 'text/html' },
    })) as typeof fetch
  await assert.rejects(
    () => fetchImgurImage('https://i.imgur.com/7MU7N0W.jpeg', htmlFetch),
    /not a PNG, JPEG, WebP or GIF/,
  )
  const tooBigFetch = (async () =>
    new Response('x', {
      status: 200,
      headers: { 'content-type': 'image/jpeg', 'content-length': String(20 * 1024 * 1024 + 1) },
    })) as typeof fetch
  await assert.rejects(
    () => fetchImgurImage('https://i.imgur.com/7MU7N0W.jpeg', tooBigFetch),
    /20 MiB limit/,
  )
  await assert.rejects(
    () => fetchImgurImage('https://imgur.com/7MU7N0W', fakeFetch),
    /direct Imgur image URL/,
  )
})
