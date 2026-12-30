import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  FreeimgSocial,
  MemorySocialTransport,
  bytesToHex,
  keyPairFromSeed,
  paramsFor,
  sha256Bytes,
} from '../../packages/protocol/src/index.ts'
import { FreeMedia, MemoryMediaTransport } from '../../packages/media/src/index.ts'
import {
  addCommentAuto,
  addToCollection,
  castVoteValue,
  collectPublicFeed,
  createCollection,
  createImagePost,
  deletePost,
  editCollection,
  editPost,
  filterTarget,
  labelTarget,
  listCollections,
  loadAuthorFeed,
  loadFeed,
  loadFollowingFeed,
  loadGlobalFeed,
  moderateFeed,
  notifyCommentBestEffort,
  publishProfileUpdate,
  publishReleaseRecord,
  readCollectionPlain,
  readOwnNotifications,
  readRecentJournal,
  readReleaseRecord,
  readPostViews,
  readTallyForPost,
  recordPostView,
  resolveReleaseFrom,
  searchFeed,
  voteTargetForPost,
} from '../../apps/cli/src/social-ops.ts'
import {
  loadKeyFile,
  loadKeyFileData,
  parseSeedInput,
  saveKeyFile,
  saveKeyFileData,
} from '../../apps/cli/src/keyfile.ts'
import { decryptVault, encryptVault, type VaultPayload } from '../../apps/cli/src/vault.ts'
import { outboxPath, readSentMessages, saveSentMessage } from '../../apps/cli/src/outbox.ts'
import {
  knownPublishers,
  loadLocalList,
  setLocalListItem,
} from '../../apps/cli/src/config.ts'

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

test('CLI post writes and removes the global public feed entry like web', async () => {
  const { social, fm } = setup()
  const k = key('feed-poster')
  const created = await createImagePost(social, k, fm, {
    image: { name: 'p.png', mime: 'image/png', bytes: pngBytes(64, 64) },
    title: 'Global post',
    tags: 'art',
  })
  const ref = `${k.publicKeyHex}:${created.postId}`

  let globalEntries = await collectPublicFeed(social)
  assert.equal(globalEntries.length, 1)
  assert.equal(globalEntries[0].postId, created.postId)
  let global = await loadGlobalFeed(social)
  assert.equal(global.length, 1)
  assert.equal(global[0].post.title, 'Global post')
  let latest = await loadFeed(social, [k.publicKeyHex], 'latest')
  assert.equal(latest.length, 1)
  let profile = await loadAuthorFeed(social, k.publicKeyHex)
  assert.equal(profile.length, 1)
  const journal = await readRecentJournal(social, k.publicKeyHex)
  assert.ok(journal.some((r: any) => r.type === 'post.created' && r.target === ref))
  const searched = await searchFeed(social, [k.publicKeyHex], 'global')
  assert.equal(searched.length, 1)

  await editPost(social, k, ref, { visibility: 'unlisted' })
  globalEntries = await collectPublicFeed(social)
  assert.equal(globalEntries.length, 0)
  global = await loadGlobalFeed(social)
  assert.equal(global.length, 0)

  await editPost(social, k, ref, { visibility: 'public' })
  assert.equal((await loadGlobalFeed(social)).length, 1)
  await deletePost(social, k, ref)
  assert.equal((await collectPublicFeed(social)).length, 0)
  assert.equal((await loadGlobalFeed(social)).length, 0)
})

test('following feed merges followed users and followed tags; moderation hides targets', async () => {
  const { social, fm } = setup()
  const alice = key('feed-alice')
  const bob = key('feed-bob')
  const provider = key('feed-mod')
  const art = await createImagePost(social, alice, fm, {
    image: { name: 'a.png', mime: 'image/png', bytes: pngBytes(20, 20) },
    title: 'Alice art',
    tags: 'art',
  })
  await createImagePost(social, bob, fm, {
    image: { name: 'b.png', mime: 'image/png', bytes: pngBytes(20, 20) },
    title: 'Bob art',
    tags: 'art',
  })
  const following = await loadFollowingFeed(social, {
    following: [alice.publicKeyHex],
    tags: ['art'],
    publishers: [alice.publicKeyHex, bob.publicKeyHex],
  })
  const ids = following.map((item) => `${item.post.authorId}/${item.post.postId}`)
  assert.ok(ids.includes(`${alice.publicKeyHex}/${art.postId}`))
  assert.equal(ids.length, 2)

  const target = voteTargetForPost(alice.publicKeyHex, art.postId)
  await filterTarget(social, provider, provider.publicKeyHex, target, 'hide')
  const feed = await loadFeed(social, [alice.publicKeyHex], 'latest')
  assert.equal(feed.length, 1)
  const moderated = await moderateFeed(social, feed, [provider.publicKeyHex])
  assert.equal(moderated.length, 0)

  await labelTarget(social, provider, provider.publicKeyHex, target, 'nsfw')
  const second = await moderateFeed(social, feed, [provider.publicKeyHex])
  assert.equal(second.length, 0)
  await assert.rejects(
    () => filterTarget(social, alice, provider.publicKeyHex, target, 'hide'),
    /signed by the provider/,
  )
})

test('profile update sets fields, avatar/banner and removes images with revision bump', async () => {
  const { social } = setup()
  const k = key('profile')
  const avatar = { name: 'avatar.png', mime: 'image/png' }
  const banner = { name: 'banner.png', mime: 'image/png' }
  const published = await publishProfileUpdate(social, k, {
    username: 'alice',
    displayName: ' Alice ',
    bio: 'hello',
    links: ['https://example.test'],
    avatar,
    banner,
  })
  assert.equal(published.username, 'alice')
  assert.equal(published.displayName, ' Alice ')
  assert.equal(published.bio, 'hello')
  assert.deepEqual(published.links, ['https://example.test'])
  assert.deepEqual(published.avatar, avatar)
  assert.deepEqual(published.banner, banner)
  assert.equal(published.revision, 1)

  const updated = await publishProfileUpdate(social, k, { bio: 'new bio' })
  assert.equal(updated.bio, 'new bio')
  assert.equal(updated.username, 'alice')
  assert.equal(updated.revision, 2)
  assert.deepEqual(updated.avatar, avatar)

  const removed = await publishProfileUpdate(social, k, { avatar: null })
  assert.equal(removed.revision, 3)
  assert.equal('avatar' in removed, false)
  assert.deepEqual(removed.banner, banner)
  await assert.rejects(
    () => publishProfileUpdate(social, k, { avatar: { huge: 'x'.repeat(5000) } }),
    /budget/,
  )
  await assert.rejects(() => publishProfileUpdate(social, k, { username: 'Bad Name' }), /Invalid username/)
})

test('comment votes target hashed comment target and notifications fire best-effort', async () => {
  const { social, fm } = setup()
  const author = key('comment-owner')
  const commenter = key('comment-guest')
  const carol = key('comment-carol')
  const created = await createImagePost(social, author, fm, {
    image: { name: 'c.png', mime: 'image/png', bytes: pngBytes(16, 16) },
    title: 'Discussion',
  })
  const ref = `${author.publicKeyHex}:${created.postId}`
  const claim: any = await (await import('../../apps/cli/src/social-ops.ts')).claimHandleOp(social, carol, 'carol_here')
  assert.equal(claim.handle, 'carol_here')
  const comment: any = await addCommentAuto(social, commenter, created.postId, {
    content: 'hi @carol_here',
  })
  const commentRef = `${commenter.publicKeyHex}:${comment.commentId}`

  await castVoteValue(social, author, ref, 1, { commentRef })
  await castVoteValue(social, commenter, ref, -1, { commentRef })
  const tally = await readTallyForPost(social, ref, { commentRef })
  assert.deepEqual(tally, { up: 1, down: 1, net: 0, voters: 2 })
  const postTally = await readTallyForPost(social, ref)
  assert.equal(postTally.voters, 0)

  const warnings = await notifyCommentBestEffort(social, commenter, author.publicKeyHex, created.postId, comment)
  assert.deepEqual(warnings, [])
  const authorNotes = await readOwnNotifications(social, author.publicKeyHex)
  assert.ok(authorNotes.some((n: any) => n.type === 'comment'))
  const carolNotes = await readOwnNotifications(social, carol.publicKeyHex)
  assert.ok(carolNotes.some((n: any) => n.type === 'mention'))
})

test('collection add/remove/edit works for public and private collections', async () => {
  const { social, fm } = setup()
  const owner = key('col-owner')
  const post = await createImagePost(social, owner, fm, {
    image: { name: 'x.png', mime: 'image/png', bytes: pngBytes(16, 16) },
    title: 'Collect me',
  })
  const ref = `${owner.publicKeyHex}:${post.postId}`
  await createCollection(social, owner, { name: 'Favs', visibility: 'public', id: 'favs' })
  const added = await addToCollection(social, owner, 'favs', ref, true)
  assert.deepEqual(added, { added: true, changed: true })
  assert.deepEqual(await addToCollection(social, owner, 'favs', ref, true), { added: false, changed: false })
  let plain = await readCollectionPlain(social, owner, owner.publicKeyHex, 'favs')
  assert.equal(plain?.entries.length, 1)
  assert.equal(plain?.entries[0].postId, post.postId)
  assert.equal((await listCollections(social, owner, ['favs']))[0].entries.length, 1)

  const edited = await editCollection(social, owner, 'favs', {
    name: 'Private favs',
    description: 'secret',
    visibility: 'private',
  })
  assert.equal(edited.state.visibility, 'private')
  plain = await readCollectionPlain(social, owner, owner.publicKeyHex, 'favs')
  assert.equal(plain?.name, 'Private favs')
  assert.equal(plain?.description, 'secret')
  assert.equal(plain?.entries.length, 1)
  assert.equal(plain?.entries[0].postId, post.postId)

  const removed = await addToCollection(social, owner, 'favs', ref, false)
  assert.deepEqual(removed, { added: false, changed: true })
  plain = await readCollectionPlain(social, owner, owner.publicKeyHex, 'favs')
  assert.equal(plain?.entries.length, 0)
})

test('release registry publishes, reads and resolves migration chains', async () => {
  const { social } = setup()
  const k = key('release-authority')
  const hash1 = 'a'.repeat(64)
  const hash2 = 'b'.repeat(64)
  const first = await publishReleaseRecord(social, k, 'fimgur.social.v1', {
    currentVersion: 1,
    wasmHash: hash1,
  })
  assert.equal(first.state.revision, 1)
  const second = await publishReleaseRecord(social, k, 'fimgur.social.v1', {
    currentVersion: 2,
    wasmHash: hash2,
    migrations: [{ from: 1, to: 2, wasmHash: hash2 }],
  })
  assert.equal(second.state.revision, 2)
  const state = await readReleaseRecord(social, 'fimgur.social.v1', k.publicKeyHex)
  assert.equal(state.currentVersion, 2)
  assert.deepEqual(resolveReleaseFrom(state, 1), { version: 2, wasmHash: hash2 })
  assert.deepEqual(resolveReleaseFrom(state, 2), { version: 2, wasmHash: hash2 })
  assert.equal(await readReleaseRecord(social, 'fimgur.social.v1', key('other').publicKeyHex), null)
})

test('vault encryption matches web envelope and key file v2 round-trips devices', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'freeimg-cli-vault-'))
  try {
    const k = key('vault-key')
    const payload: VaultPayload = {
      v: 1,
      seed: bytesToHex(k.secretKey),
      devices: [{ seed: 'ZGV2aWNl', pub: 'a'.repeat(64) }],
      createdAt: 123,
    }
    const blob = encryptVault(payload, 'correct horse battery')
    const decoded = JSON.parse(Buffer.from(blob, 'base64url').toString('utf8'))
    assert.equal(decoded.v, 1)
    assert.equal(decoded.kdf.alg, 'pbkdf2-sha256')
    assert.equal(decoded.kdf.iterations, 310000)
    assert.equal(decoded.cipher.alg, 'aes-256-gcm')
    assert.deepEqual(decryptVault(blob, 'correct horse battery'), payload)
    assert.throws(() => decryptVault(blob, 'wrong passphrase'), /Wrong passphrase/)
    assert.throws(() => encryptVault(payload, 'short'), /at least 8/)

    const file = join(dir, 'identity.json')
    await saveKeyFile(file, k.secretKey, { passphrase: 'correct horse battery' })
    assert.equal(statSync(file).mode & 0o777, 0o600)
    const raw = JSON.parse(readFileSync(file, 'utf8'))
    assert.equal(raw.v, 2)
    assert.equal(typeof raw.vault, 'string')
    assert.equal(JSON.stringify(raw).includes(bytesToHex(k.secretKey)), false)
    const data = await loadKeyFileData(file, 'correct horse battery')
    assert.equal(data.key.publicKeyHex, k.publicKeyHex)
    assert.equal(data.format, 'v2')
    assert.equal(data.devices.length, 0)
    const device = keyPairFromSeed(seed('device-1'))
    data.devices = [{ seed: 'ZGV2aWNl', pub: device.publicKeyHex }]
    await saveKeyFileData(file, data)
    const reloaded = await loadKeyFileData(file, 'correct horse battery')
    assert.deepEqual(reloaded.devices, data.devices)
    assert.equal((await loadKeyFile(file, 'correct horse battery')).publicKeyHex, k.publicKeyHex)
    await assert.rejects(() => loadKeyFileData(file, 'wrong passphrase'), /Wrong passphrase/)
    await assert.rejects(() => loadKeyFileData(file, undefined), /provide --passphrase/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('local outbox stores sent messages encrypted and readable with the owner key', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'freeimg-cli-outbox-'))
  try {
    const owner = key('outbox-owner')
    const file = join(dir, 'identity.json')
    const path = outboxPath(file)
    const record = { messageId: 'm1', createdAt: 10, senderId: owner.publicKeyHex, recipientId: 'b'.repeat(64) }
    await saveSentMessage(owner, path, record, 'very secret message')
    assert.equal(statSync(path).mode & 0o777, 0o600)
    const raw = readFileSync(path, 'utf8')
    assert.equal(raw.includes('very secret message'), false)
    const messages = await readSentMessages(owner, path)
    assert.equal(messages.length, 1)
    assert.equal(messages[0].plaintext, 'very secret message')
    assert.equal((await readSentMessages(key('other'), path)).length, 0)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('local CLI state stores following/publishers/moderators lists and known publishers', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'freeimg-cli-state-'))
  const oldConfig = process.env.FREEIMG_CONFIG_DIR
  const oldState = process.env.FREEIMG_STATE_FILE
  try {
    process.env.FREEIMG_CONFIG_DIR = dir
    delete process.env.FREEIMG_STATE_FILE
    const alice = 'a'.repeat(64)
    const bob = 'b'.repeat(64)
    const own = 'c'.repeat(64)
    await setLocalListItem('following', alice, true)
    await setLocalListItem('publishers', bob, true)
    await setLocalListItem('following', bob, true)
    await setLocalListItem('following', bob, false)
    await setLocalListItem('blocked', alice, true)
    assert.deepEqual(await loadLocalList('following'), [alice])
    assert.deepEqual(await knownPublishers(own), [alice, bob, own].sort())
    await setLocalListItem('blocked', alice, false)
    assert.deepEqual(await loadLocalList('blocked'), [])
  } finally {
    if (oldConfig === undefined) delete process.env.FREEIMG_CONFIG_DIR
    else process.env.FREEIMG_CONFIG_DIR = oldConfig
    if (oldState === undefined) delete process.env.FREEIMG_STATE_FILE
    else process.env.FREEIMG_STATE_FILE = oldState
    rmSync(dir, { recursive: true, force: true })
  }
})

test('CLI view record/show uses anonymous view receipts and dedupes by viewId', async () => {
  const { social } = setup()
  const alice = key('cli-view-alice')
  const post = await social.publishPost(
    alice,
    {
      title: 'Viewed',
      tags: [],
      items: [{ reference: { key: 'img' }, width: 10, height: 10 }],
    },
    { postId: 'v1' },
  )
  const ref = `${alice.publicKeyHex}:${post.postId}`
  const first = await recordPostView(social, ref, { viewedAt: 1000 })
  await recordPostView(social, ref, { viewedAt: 1000, viewId: first.viewId })
  const tally = await readPostViews(social, ref)
  assert.equal(tally.count, 1)
})
