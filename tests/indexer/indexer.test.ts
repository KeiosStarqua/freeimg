import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CAPS,
  FreeimgSocial,
  MemorySocialTransport,
  canonicalBytes,
  generateKeyPair,
  keyPairFromSeed,
  paramsFor,
  parseParams,
  sha256Bytes,
  trendingScoreMilli,
} from '../../packages/protocol/src/index.ts'
import { postRef, runIndexerOnce } from '../../apps/indexer/src/index.ts'

const HOUR = 3_600_000
const seed = (label: string) => sha256Bytes(new TextEncoder().encode(label))
const keys = (label: string) => keyPairFromSeed(seed(label))
type Obj = Record<string, unknown>

function entryFromState(state: Obj): Obj {
  return {
    postId: state.postId,
    authorId: state.authorId,
    title: state.title,
    tags: state.tags,
    createdAt: state.createdAt,
    postRevision: state.revision,
    scoreEstimate: 0,
  }
}

function byId(state: Obj): Record<string, Obj> {
  const out: Record<string, Obj> = {}
  for (const entry of state.entries as Obj[]) out[entry.postId as string] = entry
  return out
}

async function makeWorld() {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const now = 1_700_000_000_000
  const alice = keys('indexer-alice')
  const bob = keys('indexer-bob')
  const carol = keys('indexer-carol')
  const publisher = keys('indexer-publisher')
  const publisher2 = keys('indexer-publisher-2')

  await social.publishIdentity(alice, { username: 'indexer_alice' })
  await social.publishIdentity(bob, { username: 'indexer_bob' })
  await social.publishIdentity(carol, { username: 'indexer_carol' })

  const media = (id: string) => ({ reference: { key: `media-${id}` }, width: 64, height: 64 })
  const a1 = await social.publishPost(alice, {
    title: 'Sunset over mountain',
    tags: ['sky', 'nature'],
    items: [media('a1')],
    createdAt: now - 2 * HOUR,
  }, { postId: 'a1' })
  const a2 = await social.publishPost(alice, {
    title: 'Forest trail',
    tags: ['nature'],
    items: [media('a2')],
    createdAt: now - 10 * HOUR,
  }, { postId: 'a2' })
  const b1 = await social.publishPost(bob, {
    title: 'Secret trail',
    tags: ['nature'],
    items: [media('b1')],
    visibility: 'unlisted',
    createdAt: now - 3 * HOUR,
  }, { postId: 'b1' })
  const b2 = await social.publishPost(bob, {
    title: 'Sunset painting',
    tags: ['art'],
    items: [media('b2')],
    createdAt: now - 1 * HOUR,
  }, { postId: 'b2' })

  await social.castVote(alice, postRef(alice.publicKeyHex, 'a1'), 1)
  await social.castVote(bob, postRef(alice.publicKeyHex, 'a1'), 1)
  await social.castVote(carol, postRef(alice.publicKeyHex, 'a1'), -1)
  await social.castVote(bob, postRef(alice.publicKeyHex, 'a2'), 1)
  await social.castVote(carol, postRef(bob.publicKeyHex, 'b2'), -1)

  await social.addComment(carol, 'a1', { commentId: 'c1', content: 'great', createdAt: now - HOUR })
  await social.addComment(bob, 'a1', { commentId: 'c2', content: 'nice', createdAt: now - 30 * 60_000 })
  await social.addComment(alice, 'a1', { commentId: 'c3', content: 'oops', createdAt: now - 10 * 60_000 })
  await social.editComment(alice, 'a1', 'c3', { deleted: true })

  const ghost = {
    postId: 'ghost',
    authorId: alice.publicKeyHex,
    title: 'Ghost',
    tags: [],
    createdAt: now - 5 * HOUR,
    postRevision: 1,
    scoreEstimate: 0,
  }
  await social.publishDiscoveryIndex(
    alice,
    paramsFor.discovery('latest', alice.publicKeyHex, 'all', '00'),
    { entries: [entryFromState(a1.state), entryFromState(a2.state), ghost] },
  )
  await social.publishDiscoveryIndex(
    bob,
    paramsFor.discovery('latest', bob.publicKeyHex, 'all', '00'),
    { entries: [entryFromState(b1.state), entryFromState(b2.state)] },
  )

  return { transport, social, now, alice, bob, carol, publisher, publisher2 }
}

test('indexer reads the global public feed without configured sources', async () => {
  const { social, now, alice, publisher } = await makeWorld()
  const post = await social.publishPost(alice, {
    title: 'Feed only post',
    tags: ['feed'],
    items: [{ reference: { key: 'feed-img' }, width: 10, height: 10 }],
    createdAt: now - HOUR,
  }, { postId: 'feed1' })
  await social.publishPublicFeedEntry(alice, {
    postId: 'feed1',
    title: 'Feed only post',
    tags: ['feed'],
    createdAt: post.state!.createdAt as number,
    postRevision: 1,
  })
  const summary = await runIndexerOnce({
    social,
    publisherKey: publisher,
    sources: [],
    feedDays: 1,
    computeTallies: false,
    now,
  })
  assert.equal(summary.posts, 1)
  assert.equal(summary.errors.length, 0)
  const latest = await social.readDiscoveryIndex(
    paramsFor.discovery('latest', publisher.publicKeyHex, 'all', '00'),
  )
  assert.deepEqual((latest!.entries as Obj[]).map((e) => e.postId), ['feed1'])
})

test('indexer verifies posts, computes scores and publishes signed discovery indexes', async () => {
  const { social, now, alice, bob, carol, publisher, publisher2 } = await makeWorld()
  const sources = [alice.publicKeyHex, bob.publicKeyHex, carol.publicKeyHex]
  const summary = await runIndexerOnce({ social, publisherKey: publisher, sources, now })

  assert.equal(summary.publisher, publisher.publicKeyHex)
  assert.deepEqual(summary.sources, sources)
  assert.equal(summary.posts, 3)
  assert.deepEqual(summary.errors, [])

  const names = summary.published.map((p) => `${p.index}/${p.bucket}`)
  for (const name of [
    'latest/all',
    'trending/all',
    'top/all',
    'tag/nature',
    'tag/sky',
    'tag/art',
    'search/sunset',
    'search/nature',
    'search/mountain',
    'search/forest',
    'search/art',
  ]) {
    assert.ok(names.includes(name), `missing published bucket ${name}`)
  }

  const read = (index: string, bucket: string, pub = publisher.publicKeyHex) =>
    social.readDiscoveryIndex(paramsFor.discovery(index, pub, bucket, '00'))

  const expected = {
    a1: trendingScoreMilli(2, 1, 2, 2),
    a2: trendingScoreMilli(1, 0, 0, 10),
    b2: trendingScoreMilli(0, 1, 0, 1),
  }
  assert.ok(expected.a1 > expected.a2 && expected.a2 > expected.b2)
  assert.equal(expected.b2, 0)

  const latest = await read('latest', 'all')
  assert.ok(latest)
  assert.deepEqual(
    (latest.entries as Obj[]).map((e) => e.postId).sort(),
    ['a1', 'a2', 'b2'],
  )
  const latestById = byId(latest)
  for (const id of ['a1', 'a2', 'b2']) assert.equal(latestById[id].scoreEstimate, expected[id])

  const trending = await read('trending', 'all')
  assert.ok(trending)
  const trendingById = byId(trending)
  assert.deepEqual(
    (trending.entries as Obj[]).map((e) => e.postId).sort(),
    ['a1', 'a2', 'b2'],
  )
  for (const id of ['a1', 'a2', 'b2']) assert.equal(trendingById[id].scoreEstimate, expected[id])

  const top = await read('top', 'all')
  assert.ok(top)
  const topById = byId(top)
  assert.equal(topById.a1.scoreEstimate, 2000)
  assert.equal(topById.a2.scoreEstimate, 1000)
  assert.equal(topById.b2.scoreEstimate, 0)

  const tagNature = await read('tag', 'nature')
  assert.ok(tagNature)
  assert.deepEqual(
    (tagNature.entries as Obj[]).map((e) => e.postId).sort(),
    ['a1', 'a2'],
  )
  const tagArt = await read('tag', 'art')
  assert.ok(tagArt)
  assert.deepEqual(
    (tagArt.entries as Obj[]).map((e) => e.postId),
    ['b2'],
  )

  const searchSunset = await read('search', 'sunset')
  assert.ok(searchSunset)
  assert.deepEqual(
    (searchSunset.entries as Obj[]).map((e) => e.postId).sort(),
    ['a1', 'b2'],
  )
  const searchNature = await read('search', 'nature')
  assert.ok(searchNature)
  assert.deepEqual(
    (searchNature.entries as Obj[]).map((e) => e.postId).sort(),
    ['a1', 'a2'],
  )
  const searchMountain = await read('search', 'mountain')
  assert.ok(searchMountain)
  assert.deepEqual(
    (searchMountain.entries as Obj[]).map((e) => e.postId),
    ['a1'],
  )

  // A second run with identical content must not bump revisions.
  const revisionBefore = latest.revision
  const again = await runIndexerOnce({ social, publisherKey: publisher, sources, now })
  assert.deepEqual(again.published, [])
  const latestAgain = await read('latest', 'all')
  assert.ok(latestAgain)
  assert.equal(latestAgain.revision, revisionBefore)

  // A second publisher trims each bucket by the bucket's own ranking.
  const trimmed = await runIndexerOnce({
    social,
    publisherKey: publisher2,
    sources: [alice.publicKeyHex, bob.publicKeyHex],
    maxPosts: 2,
    now,
  })
  assert.deepEqual(trimmed.errors, [])
  const latest2 = await read('latest', 'all', publisher2.publicKeyHex)
  assert.ok(latest2)
  assert.deepEqual(
    (latest2.entries as Obj[]).map((e) => e.postId).sort(),
    ['a1', 'b2'],
  )
  const trending2 = await read('trending', 'all', publisher2.publicKeyHex)
  assert.ok(trending2)
  assert.deepEqual(
    (trending2.entries as Obj[]).map((e) => e.postId).sort(),
    ['a1', 'a2'],
  )
  const top2 = await read('top', 'all', publisher2.publicKeyHex)
  assert.ok(top2)
  assert.deepEqual(
    (top2.entries as Obj[]).map((e) => e.postId).sort(),
    ['a1', 'a2'],
  )
})

test('indexer skips missing/unlisted posts and survives source, post and tally failures', async () => {
  const { social, now, alice, bob } = await makeWorld()
  const bobParams = paramsFor.discovery('latest', bob.publicKeyHex, 'all', '00')
  const bobState = await social.readDiscoveryIndex(bobParams)
  assert.ok(bobState)
  await social.publishDiscoveryIndex(bob, bobParams, {
    entries: [
      ...(bobState.entries as Obj[]),
      {
        postId: 'boom',
        authorId: bob.publicKeyHex,
        title: 'Boom',
        tags: [],
        createdAt: now - 2 * HOUR,
        postRevision: 1,
        scoreEstimate: 0,
      },
    ],
    revision: (bobState.revision as number) + 1,
  })

  const brokenSource = keys('indexer-broken-source')
  const proxy = Object.create(social) as FreeimgSocial
  proxy.readDiscoveryIndex = async (params: Uint8Array) => {
    const parsed = parseParams(params)
    if (parsed.args[0] === 'latest' && parsed.args[1] === brokenSource.publicKeyHex) {
      throw new Error('source offline')
    }
    return social.readDiscoveryIndex(params)
  }
  proxy.readPost = async (authorId: string, postId: string, params?: Uint8Array) => {
    if (postId === 'boom') throw new Error('post read failed')
    return social.readPost(authorId, postId, params)
  }
  proxy.readVoteTally = async (targetId: string) => {
    if (targetId === postRef(alice.publicKeyHex, 'a1')) throw new Error('vote shards offline')
    return social.readVoteTally(targetId)
  }
  proxy.readCommentPage = async (postId: string, slot?: { epoch?: number; shard?: string; segment?: string }) => {
    if (postId === 'a1') throw new Error('comment pages offline')
    return social.readCommentPage(postId, slot)
  }

  const publisher = keys('indexer-publisher-fail')
  const summary = await runIndexerOnce({
    social: proxy,
    publisherKey: publisher,
    sources: [alice.publicKeyHex, bob.publicKeyHex, brokenSource.publicKeyHex],
    now,
  })

  assert.equal(summary.posts, 3)
  assert.ok(summary.errors.some((e) => e.stage === 'source' && e.source === brokenSource.publicKeyHex))
  assert.ok(summary.errors.some((e) => e.stage === 'post' && e.postId === 'boom'))
  assert.ok(summary.errors.some((e) => e.stage === 'votes' && e.postId === 'a1'))
  assert.ok(summary.errors.some((e) => e.stage === 'comments' && e.postId === 'a1'))

  const latest = await social.readDiscoveryIndex(
    paramsFor.discovery('latest', publisher.publicKeyHex, 'all', '00'),
  )
  assert.ok(latest)
  const ids = (latest.entries as Obj[]).map((e) => e.postId).sort()
  assert.deepEqual(ids, ['a1', 'a2', 'b2'])
})

test('indexer reduces entries when a discovery state exceeds the size cap', async () => {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const now = 1_700_000_000_000
  const author = keys('indexer-too-large-author')
  const publisher = keys('indexer-too-large-publisher')
  const bigRef = { key: 'x'.repeat(4000) }
  const states: Obj[] = []
  for (let i = 0; i < 130; i++) {
    const res = await social.publishPost(author, {
      title: 'Item',
      tags: [],
      items: [{ reference: bigRef, width: 10, height: 10 }],
      createdAt: now - 1000 + i,
    }, { postId: `p${i}` })
    states.push(res.state as Obj)
  }
  await social.publishDiscoveryIndex(
    author,
    paramsFor.discovery('latest', author.publicKeyHex, 'all', '00'),
    { entries: states.map(entryFromState) },
  )

  const summary = await runIndexerOnce({
    social,
    publisherKey: publisher,
    sources: [author.publicKeyHex],
    maxPosts: 200,
    computeTallies: false,
    now,
  })
  assert.deepEqual(summary.errors, [])
  assert.equal(summary.posts, 130)

  const latest = await social.readDiscoveryIndex(
    paramsFor.discovery('latest', publisher.publicKeyHex, 'all', '00'),
  )
  assert.ok(latest)
  const count = (latest.entries as Obj[]).length
  assert.ok(count > 0 && count < 130, `expected trimmed entries, got ${count}`)
  assert.ok(canonicalBytes(latest).length <= CAPS.discovery)
  const latestPub = summary.published.find((p) => p.index === 'latest' && p.bucket === 'all')
  assert.ok(latestPub)
  assert.equal(latestPub.entries, count)
})

test('indexer publishes popular bucket ranked by view count', async () => {
  const { social, now, alice, bob, publisher } = await makeWorld()
  const a1 = postRef(alice.publicKeyHex, 'a1')
  const b2 = postRef(bob.publicKeyHex, 'b2')
  for (let i = 0; i < 3; i++) await social.recordView(generateKeyPair(), a1)
  await social.recordView(generateKeyPair(), b2)
  // Replaying the same viewId does not inflate the count.
  const viewer = generateKeyPair()
  const first = await social.recordView(viewer, b2, { viewedAt: 1000 })
  await social.recordView(viewer, b2, { viewId: first.viewId, viewedAt: 1000 })

  const summary = await runIndexerOnce({
    social,
    publisherKey: publisher,
    sources: [alice.publicKeyHex, bob.publicKeyHex],
    now,
  })
  assert.deepEqual(summary.errors, [])
  const popular = await social.readDiscoveryIndex(
    paramsFor.discovery('top', publisher.publicKeyHex, 'popular', '00'),
  )
  assert.ok(popular)
  const entries = popular.entries as Obj[]
  assert.deepEqual(entries.map((e) => e.postId), ['a1', 'b2'])
  assert.equal(entries[0].scoreEstimate, 3000)
  assert.equal(entries[1].scoreEstimate, 2000)
  assert.ok(summary.published.some((p) => p.index === 'top' && p.bucket === 'popular'))
  const tally = await social.readViewCount(a1)
  assert.equal(tally.count, 3)
})
