// Real-node smoke test for the Freeimg social object contract.
// Spawns an isolated local Freenet peer and exercises PUT/GET/UPDATE across two
// connections: identity, post revision, comment CRDT merge and vote buckets.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { peer } from '../../tools/lab/peer.ts'
import {
  FreeimgSocial,
  FreenetSocialTransport,
  SOCIAL_WASM_CODE_HASH,
  VIEW_WASM_CODE_HASH,
  commentPageParams,
  generateKeyPair,
  openFreenetWs,
  paramsFor,
  publicFeedDay,
  publicFeedShard,
  tallyVotes,
} from '../../packages/protocol/src/index.ts'

const port = Number(process.env.TEST_SOCIAL_PEER_PORT || 18991)
const dir = mkdtempSync(join(tmpdir(), 'freeimg-social-peer-'))
const wasm = new Uint8Array(
  readFileSync(
    fileURLToPath(
      new URL('../../packages/contract-artifacts/dist/freeimg-social-object.wasm', import.meta.url),
    ),
  ),
)
const viewWasm = new Uint8Array(
  readFileSync(
    fileURLToPath(
      new URL('../../packages/contract-artifacts/dist/freeimg-view-object.wasm', import.meta.url),
    ),
  ),
)
let node: any
try {
  node = await peer(dir, port)
  const makeTransport = () =>
    new FreenetSocialTransport({
      wasm,
      wasmHash: SOCIAL_WASM_CODE_HASH,
      viewWasm,
      viewWasmHash: VIEW_WASM_CODE_HASH,
      connect: () => openFreenetWs(`ws://127.0.0.1:${port}/v1/contract/command`, { timeoutMs: 9000 }),
      timeoutMs: 45_000,
    })
  const transportA = makeTransport()
  const transportB = makeTransport()
  const socialA = new FreeimgSocial(transportA)
  const socialB = new FreeimgSocial(transportB)

  const alice = generateKeyPair()
  const bob = generateKeyPair()

  await socialA.publishIdentity(alice, { username: 'alice', displayName: 'Alice', bio: 'hello' })
  const identity = await socialB.readIdentity(alice.publicKeyHex)
  if (!identity || identity.username !== 'alice') throw Error('identity roundtrip failed')
  console.log('✓ identity PUT/GET verified across two connections')

  const post = await socialA.publishPost(alice, {
    title: 'Mountain Adventures',
    description: 'real peer post',
    tags: ['nature', 'travel'],
    items: [
      {
        id: 'img1',
        reference: { kind: 'media', v: 1, binding: 'test-binding', descriptor: 'test-descriptor' },
        kind: 'image',
        width: 800,
        height: 600,
      },
    ],
  })
  const fetched = await socialB.readPost(alice.publicKeyHex, post.postId)
  if (!fetched || fetched.title !== 'Mountain Adventures') throw Error('post roundtrip failed')
  console.log('✓ post PUT/GET verified')

  const updated = await socialA.updatePost(alice, post.postId, { title: 'Mountain Adventures v2' })
  if ((updated.state as any).revision !== 2) throw Error('post revision not incremented')
  const fetched2 = await socialB.readPost(alice.publicKeyHex, post.postId)
  if (!fetched2 || fetched2.title !== 'Mountain Adventures v2') throw Error('post update failed')
  console.log('✓ post UPDATE revision merge verified')

  const feedCreatedAt = (post.state as any).createdAt as number
  const feedDay = publicFeedDay(feedCreatedAt)
  await socialA.publishPublicFeedEntry(alice, {
    postId: post.postId,
    title: 'Mountain Adventures v2',
    tags: ['nature', 'travel'],
    createdAt: feedCreatedAt,
    postRevision: 2,
  })
  const feedRecords = await socialB.readPublicFeedShard(feedDay, publicFeedShard(alice.publicKeyHex))
  if (!feedRecords.some((r) => r.authorId === alice.publicKeyHex && r.postId === post.postId && r.revision === 1)) {
    throw Error('public feed entry roundtrip failed')
  }
  await socialA.publishPublicFeedEntry(alice, {
    postId: post.postId,
    title: 'Mountain Adventures v2',
    tags: ['nature', 'travel'],
    createdAt: feedCreatedAt,
    postRevision: 2,
    deleted: true,
    revision: 2,
  })
  const feedRecords2 = await socialB.readPublicFeedShard(feedDay, publicFeedShard(alice.publicKeyHex))
  const entry = feedRecords2.find((r) => r.authorId === alice.publicKeyHex && r.postId === post.postId)
  if (!entry || entry.revision !== 2 || entry.deleted !== true) throw Error('public feed tombstone failed')
  console.log('✓ public feed record PUT/UPDATE/GET verified')

  const slot = { epoch: 0, shard: '00', segment: '2026-12/00001' }
  await socialA.addComment(alice, post.postId, { commentId: 'c1', content: 'from alice' }, slot)
  await socialB.addComment(bob, post.postId, { commentId: 'c1', content: 'from bob' }, slot)
  const pageA = await socialA.readCommentPage(post.postId, slot)
  const pageB = await socialB.readCommentPage(post.postId, slot)
  if (pageA.length !== 2 || pageB.length !== 2) throw Error('comment merge failed: ' + pageA.length + '/' + pageB.length)
  console.log('✓ concurrent comment record-log merge verified')

  await socialA.castVote(alice, post.postId, 1)
  await socialB.castVote(bob, post.postId, 1)
  const records: any[] = []
  for (const [voter] of [
    [alice, 'a'],
    [bob, 'b'],
  ] as const) {
    records.push(...(await socialA.readVoteBucket(post.postId, voter.publicKeyHex)))
  }
  const tally = tallyVotes(records)
  if (tally.up !== 2) throw Error('vote tally failed: ' + JSON.stringify(tally))
  console.log('✓ vote shard contracts verified')

  const viewTarget = `${alice.publicKeyHex}:${post.postId}`
  await socialA.recordView(generateKeyPair(), viewTarget)
  await socialB.recordView(generateKeyPair(), viewTarget)
  const views = await socialB.readViewCount(viewTarget)
  if (views.count !== 2) throw Error('view count failed: ' + JSON.stringify(views))
  console.log('✓ view contract sharded receipts verified')

  const params = paramsFor.journal(alice.publicKeyHex, '2026-12/00001')
  const j = await socialB.read(params)
  if (j !== null) throw Error('unexpected journal state')
  console.log('✓ missing contract reads as null')
  console.log('SOCIAL PEER SMOKE OK')
} finally {
  try {
    node?.kill('SIGKILL')
  } catch {}
  rmSync(dir, { recursive: true, force: true })
}
