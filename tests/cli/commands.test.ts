import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  FreeimgSocial,
  MemorySocialTransport,
  bytesToHex,
  journalSegment,
  keyPairFromSeed,
  paramsFor,
  sha256Bytes,
} from '../../packages/protocol/src/index.ts'
import { FreeMedia, MemoryMediaTransport } from '../../packages/media/src/index.ts'
import {
  addCommentAuto,
  castVoteValue,
  claimHandleOp,
  createCollection,
  createImagePost,
  deletePost,
  editCommentByRef,
  editPost,
  filterTarget,
  getPost,
  labelTarget,
  listCollections,
  listComments,
  parsePostRef,
  readCollectionPlain,
  readModerationSummary,
  readOwnMessages,
  readOwnNotifications,
  readTallyForPost,
  readEdgeActive,
  reportTarget,
  resolveHandleQuery,
  resolveRecipient,
  searchDiscovery,
  sendPrivateMessageBestEffort,
  setEdge,
  toggleBookmark,
  publishIdentityWithUsername,
} from '../../apps/cli/src/social-ops.ts'
import {
  generateIdentityKey,
  loadKeyFile,
  parseSeedInput,
  saveKeyFile,
} from '../../apps/cli/src/keyfile.ts'
import { imageDimensions } from '../../apps/cli/src/image.ts'
import { parseArgs, stringArg } from '../../apps/cli/src/args.ts'

const seed = (label: string) => sha256Bytes(new TextEncoder().encode(label))
const key = (label: string) => keyPairFromSeed(seed(label))

function pngBytes(width: number, height: number) {
  const b = new Uint8Array(64)
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0)
  b.set([0x49, 0x48, 0x44, 0x52], 12)
  const view = new DataView(b.buffer)
  view.setUint32(16, width)
  view.setUint32(20, height)
  for (let i = 24; i < b.length; i++) b[i] = i & 0xff
  return b
}

function setup() {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const fm = new FreeMedia({
    transport: new MemoryMediaTransport(),
    retryAttempts: 1,
    retryBaseMs: 0,
    sleepFn: async () => {},
  })
  return { transport, social, fm }
}

test('args parser keeps existing flags and supports repeated/equals options', () => {
  const a = parseArgs(['post', 'a.png', '--title', 'Hi there', '--tags=a,b', '--source', 'x', '--source', 'y', '--help'])
  assert.deepEqual(a._, ['post', 'a.png'])
  assert.equal(stringArg(a, 'title'), 'Hi there')
  assert.equal(a.tags, 'a,b')
  assert.deepEqual(a.source, ['x', 'y'])
  assert.equal(a.help, true)
})

test('image dimension parser reads PNG headers and fails clearly on unknown data', () => {
  assert.deepEqual(imageDimensions(pngBytes(320, 200), 'image/png'), { width: 320, height: 200 })
  assert.throws(() => imageDimensions(new Uint8Array([1, 2, 3]), 'image/png'), /dimensions|PNG/i)
  assert.throws(() => imageDimensions(new Uint8Array([1, 2, 3]), 'application/octet-stream'), /dimensions/i)
})

test('key file helpers store seed mode 0600 and import hex/base64url seeds', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'freeimg-cli-key-'))
  try {
    const file = join(dir, 'identity.json')
    const generated = generateIdentityKey()
    await saveKeyFile(file, generated.secretKey)
    assert.equal(statSync(file).mode & 0o777, 0o600)
    const raw = JSON.parse(readFileSync(file, 'utf8'))
    assert.equal(raw.v, 1)
    assert.equal(raw.seed, bytesToHex(generated.secretKey))
    const loaded = await loadKeyFile(file)
    assert.equal(loaded.publicKeyHex, generated.publicKeyHex)
    const hex = bytesToHex(seed('import-hex'))
    const b64 = Buffer.from(seed('import-b64')).toString('base64url')
    assert.equal(bytesToHex(parseSeedInput(hex)), hex)
    assert.equal(bytesToHex(parseSeedInput(b64)), bytesToHex(seed('import-b64')))
    assert.throws(() => parseSeedInput('not-a-seed'), /Invalid recovery seed/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('identity new publishes identity state and show reads it', async () => {
  const { social } = setup()
  const k = key('alice')
  const result: any = await publishIdentityWithUsername(social, k, 'alice')
  assert.equal(result.state.username, 'alice')
  const state: any = await social.readIdentity(k.publicKeyHex)
  assert.equal(state.username, 'alice')
  assert.equal(state.publicKey, k.publicKeyHex)
  await assert.rejects(() => publishIdentityWithUsername(social, k, 'Bad Name'), /Invalid username/)
})

test('post upload/show/edit/delete, journal and discovery work with in-memory transports', async () => {
  const { social, fm } = setup()
  const k = key('poster')
  const created = await createImagePost(social, k, fm, {
    image: { name: 'photo.png', mime: 'image/png', bytes: pngBytes(320, 200) },
    title: 'Hello Freenet',
    description: 'a test post',
    tags: 'Travel, art',
    visibility: 'public',
  })
  assert.equal(created.state.title, 'Hello Freenet')
  assert.deepEqual(created.state.tags, ['art', 'travel'])
  assert.equal(created.state.items.length, 1)
  assert.equal(created.state.items[0].width, 320)
  assert.equal(created.state.items[0].height, 200)
  assert.equal(created.state.items[0].altText, 'Hello Freenet')
  const ref = `${k.publicKeyHex}:${created.postId}`
  const parsed = parsePostRef(ref)
  assert.deepEqual(parsed, { authorId: k.publicKeyHex, postId: created.postId })
  assert.deepEqual(parsePostRef(k.publicKeyHex, created.postId), parsed)

  const shown: any = await getPost(social, ref)
  assert.equal(shown.postId, created.postId)
  assert.equal(shown.visibility, 'public')

  const journal: any[] = await social.readJournal(k.publicKeyHex, journalSegment(Date.now(), 1))
  assert.ok(journal.some((r) => r.type === 'post.created' && r.target === ref))

  const latestParams = paramsFor.discovery('latest', k.publicKeyHex, 'all', '00')
  const latest: any = await social.readDiscoveryIndex(latestParams)
  assert.equal(latest.entries.length, 1)
  assert.equal(latest.entries[0].postId, created.postId)
  const tagParams = paramsFor.discovery('tag', k.publicKeyHex, 'art', '00')
  const tagIndex: any = await social.readDiscoveryIndex(tagParams)
  assert.ok(tagIndex.entries.some((e: any) => e.postId === created.postId))

  const search = await searchDiscovery(social, 'freenet', [k.publicKeyHex])
  assert.equal(search.length, 1)
  assert.equal(search[0].postId, created.postId)

  const edited: any = await editPost(social, k, ref, { title: 'Updated title', visibility: 'unlisted' })
  assert.equal(edited.revision, 2)
  assert.equal(edited.title, 'Updated title')
  assert.equal(edited.visibility, 'unlisted')
  const latest2: any = await social.readDiscoveryIndex(latestParams)
  assert.equal(latest2.entries.find((e: any) => e.postId === created.postId).title, 'Updated title')

  const deleted: any = await deletePost(social, k, ref)
  assert.equal(deleted.status, 'deleted')
  const latest3: any = await social.readDiscoveryIndex(latestParams)
  assert.equal(latest3.entries.some((e: any) => e.postId === created.postId), false)
})

test('comments, nested replies, edit/delete tombstones and votes/tally', async () => {
  const { social, fm } = setup()
  const author = key('comment-author')
  const voter = key('voter')
  const created = await createImagePost(social, author, fm, {
    image: { name: 'c.png', mime: 'image/png', bytes: pngBytes(100, 100) },
    title: 'Comments',
  })
  const ref = `${author.publicKeyHex}:${created.postId}`
  const first: any = await addCommentAuto(social, author, created.postId, { content: 'first' })
  const second: any = await addCommentAuto(social, voter, created.postId, {
    content: 'reply',
    parentId: `${author.publicKeyHex}:${first.commentId}`,
  })
  const list = await listComments(social, created.postId)
  assert.equal(list.length, 2)
  assert.equal(list.find((c: any) => c.commentId === second.commentId).parentId, `${author.publicKeyHex}:${first.commentId}`)

  await editCommentByRef(social, author, ref, `${author.publicKeyHex}:${first.commentId}`, { content: 'edited' })
  let after = await listComments(social, created.postId)
  assert.equal(after.find((c: any) => c.commentId === first.commentId).content, 'edited')
  await editCommentByRef(social, author, ref, `${author.publicKeyHex}:${first.commentId}`, { deleted: true })
  after = await listComments(social, created.postId)
  const tomb: any = after.find((c: any) => c.commentId === first.commentId)
  assert.equal(tomb.deleted, true)
  assert.equal(tomb.content, '')

  await castVoteValue(social, author, ref, 1)
  await castVoteValue(social, voter, ref, -1)
  let tally = await readTallyForPost(social, ref)
  assert.deepEqual(tally, { up: 1, down: 1, net: 0, voters: 2 })
  await castVoteValue(social, voter, ref, 0)
  tally = await readTallyForPost(social, ref)
  assert.deepEqual(tally, { up: 1, down: 0, net: 1, voters: 2 })
})

test('social graph, tags and handles work', async () => {
  const { social } = setup()
  const alice = key('graph-alice')
  const bob = key('graph-bob')
  await setEdge(social, alice, 'follow', 'user', bob.publicKeyHex, true)
  assert.equal(await readEdgeActive(social, alice.publicKeyHex, 'follow', 'user', bob.publicKeyHex), true)
  await setEdge(social, alice, 'follow', 'user', bob.publicKeyHex, false)
  assert.equal(await readEdgeActive(social, alice.publicKeyHex, 'follow', 'user', bob.publicKeyHex), false)
  await setEdge(social, alice, 'mute', 'user', bob.publicKeyHex, true)
  await setEdge(social, alice, 'block', 'user', bob.publicKeyHex, true)
  assert.equal(await readEdgeActive(social, alice.publicKeyHex, 'mute', 'user', bob.publicKeyHex), true)
  assert.equal(await readEdgeActive(social, alice.publicKeyHex, 'block', 'user', bob.publicKeyHex), true)
  await setEdge(social, alice, 'follow', 'tag', 'art', true)
  assert.equal(await readEdgeActive(social, alice.publicKeyHex, 'follow', 'tag', 'art'), true)
  await setEdge(social, alice, 'follow', 'tag', 'art', false)
  assert.equal(await readEdgeActive(social, alice.publicKeyHex, 'follow', 'tag', 'art'), false)

  const claim: any = await claimHandleOp(social, alice, 'alice_art')
  assert.equal(claim.owner, alice.publicKeyHex)
  const resolved = await resolveHandleQuery(social, '@alice_art')
  assert.equal(resolved?.owner, alice.publicKeyHex)
  assert.equal(resolved?.key, 'alice_art~' + alice.publicKeyHex.slice(0, 4))
  const bySuffix = await resolveHandleQuery(social, resolved!.key)
  assert.equal(bySuffix?.owner, alice.publicKeyHex)
  assert.equal(await resolveHandleQuery(social, 'nobody_here'), null)
  await assert.rejects(() => claimHandleOp(social, alice, 'ab'), /Invalid handle/)
})

test('collections create/list and private bookmark toggle match web semantics', async () => {
  const { social, fm } = setup()
  const owner = key('collection-owner')
  const post = await createImagePost(social, owner, fm, {
    image: { name: 'b.png', mime: 'image/png', bytes: pngBytes(10, 10) },
    title: 'Bookmark me',
  })
  const created = await createCollection(social, owner, {
    name: 'Favorites',
    visibility: 'public',
    id: 'favs',
    description: 'my favorites',
  })
  assert.equal(created.id, 'favs')
  const priv = await createCollection(social, owner, { name: 'Secret', visibility: 'private', id: 'secret' })
  assert.equal(priv.state.name, '')
  const listed = await listCollections(social, owner, ['favs', 'secret'])
  assert.equal(listed.find((c: any) => c.id === 'favs').name, 'Favorites')
  assert.equal(listed.find((c: any) => c.id === 'secret').name, 'Secret')

  const added = await toggleBookmark(social, owner, owner.publicKeyHex, post.postId)
  assert.equal(added, true)
  const plain = await readCollectionPlain(social, owner, owner.publicKeyHex, 'bookmarks')
  assert.equal(plain?.visibility, 'private')
  assert.equal(plain?.name, 'Bookmarks')
  assert.equal(plain?.entries.length, 1)
  assert.equal(plain?.entries[0].postId, post.postId)
  assert.equal(plain?.entries[0].authorId, owner.publicKeyHex)
  const removed = await toggleBookmark(social, owner, owner.publicKeyHex, post.postId)
  assert.equal(removed, false)
  assert.equal((await readCollectionPlain(social, owner, owner.publicKeyHex, 'bookmarks'))?.entries.length, 0)
})

test('private messages send/inbox and notifications work with handle recipient', async () => {
  const { social } = setup()
  const alice = key('msg-alice')
  const bob = key('msg-bob')
  await claimHandleOp(social, bob, 'bob_chat')
  const resolved = await resolveRecipient(social, '@bob_chat')
  assert.equal(resolved, bob.publicKeyHex)

  const sent: any = await sendPrivateMessageBestEffort(social, alice, resolved, 'hello bob')
  assert.equal(sent.recipientId, bob.publicKeyHex)
  assert.equal(sent.senderId, alice.publicKeyHex)
  const inbox = await readOwnMessages(social, bob, bob.publicKeyHex)
  assert.equal(inbox.length, 1)
  assert.equal(inbox[0].plaintext, 'hello bob')
  assert.equal(inbox[0].record.senderId, alice.publicKeyHex)
  assert.equal((await readOwnMessages(social, alice, alice.publicKeyHex)).length, 0)

  const notifications = await readOwnNotifications(social, bob.publicKeyHex)
  assert.equal(notifications.length, 1)
  assert.equal(notifications[0].type, 'message')
  assert.equal(notifications[0].senderId, alice.publicKeyHex)
  assert.equal(notifications[0].targetId, alice.publicKeyHex)
})

test('moderation report/label/filter/summary work', async () => {
  const { social } = setup()
  const provider = key('mod-provider')
  const reporter = key('mod-reporter')
  const target = 'target-post-1'
  const report: any = await reportTarget(social, reporter, provider.publicKeyHex, target, 'spam content', 'spam')
  assert.equal(report.record.kind, 'report')
  await labelTarget(social, provider, provider.publicKeyHex, target, 'nsfw')
  await filterTarget(social, provider, provider.publicKeyHex, target, 'hide')
  const out = await readModerationSummary(social, provider.publicKeyHex)
  assert.equal(out.summary.reports.length, 1)
  assert.deepEqual(out.summary.labels[target].sort(), ['nsfw'])
  assert.equal(out.summary.filters.length, 1)
  assert.equal(out.summary.filters[0].action, 'hide')
})

test('CLI private messages use forward-secret v2 with prekey stores', async () => {
  const { MemoryPrekeyStore, isPrivateMessageV2 } = await import('../../packages/protocol/src/index.ts')
  const { social } = setup()
  const alice = key('cli-fs-alice')
  const bob = key('cli-fs-bob')
  const aliceStore = new MemoryPrekeyStore()
  const bobStore = new MemoryPrekeyStore()
  await social.ensurePrekeyBundle(bob, bobStore)
  const record = await sendPrivateMessageBestEffort(social, alice, bob.publicKeyHex, 'forward secret cli', {
    prekeyStore: aliceStore,
  })
  assert.ok(record.messageId)
  const inbox = await readOwnMessages(social, bob, bob.publicKeyHex, 6, { prekeyStore: bobStore })
  assert.equal(inbox.length, 1)
  assert.equal(inbox[0].plaintext, 'forward secret cli')
  assert.equal(isPrivateMessageV2(record.ciphertext), true)
})
