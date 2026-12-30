import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { blake3 } from '@noble/hashes/blake3.js'
import {
  bytesToHex,
  CAPS,
  FreeimgSocial,
  FreenetSocialTransport,
  MemorySocialTransport,
  ProtocolError,
  SIGNATURE_DOMAINS,
  SOCIAL_WASM_CODE_HASH_HEX,
  TAGS,
  VIEW_WASM_CODE_HASH_HEX,
  buildCollectionState,
  buildCommentRecord,
  buildIdentityState,
  buildPostState,
  buildSocialEdgeRecord,
  buildViewRecord,
  buildVoteRecord,
  canonicalJson,
  commentPageParams,
  commentScore,
  bestCommentScore,
  decodeState,
  decryptPrivateMessage,
  extractMentions,
  generateKeyPair,
  handleKey,
  isTargetHidden,
  keyPairFromSeed,
  makeDeviceGrant,
  mergePublicFeedRecords,
  mergeStates,
  openPrivateCollection,
  paramsFor,
  publicFeedDay,
  publicFeedShard,
  publicFeedShards,
  parseCanonicalJson,
  parseParams,
  resolveHandleClaim,
  resolveReleaseTarget,
  sha256Bytes,
  socialGraphParams,
  socialShard,
  sortComments,
  summarizeModeration,
  tallyVotes,
  trendingScoreMilli,
  validateStateBytes,
  viewPageParams,
  viewShard,
  voteBucketParams,
  voteShard,
} from '../../packages/protocol/src/index.ts'

const seed = (label: string) => sha256Bytes(new TextEncoder().encode(label))
const keys = (label: string) => keyPairFromSeed(seed(label))

test('canonical JSON, params and contracts hash vectors match expectations', () => {
  assert.equal(
    canonicalJson({ b: 1, a: 'line\n"x"', arr: [true, null, -1] }),
    '{"a":"line\\n\\"x\\"","arr":[true,null,-1],"b":1}',
  )
  assert.deepEqual(parseCanonicalJson(new TextEncoder().encode('{"a":1,"b":[2,3]}')), { a: 1, b: [2, 3] })
  assert.throws(() => parseCanonicalJson(new TextEncoder().encode('{"a": 1}')), ProtocolError)
  assert.throws(() => parseCanonicalJson(new TextEncoder().encode('{"a":1.5}')), ProtocolError)
  assert.throws(() => canonicalJson({ a: Number.MAX_SAFE_INTEGER + 1 }), ProtocolError)
  assert.equal(SOCIAL_WASM_CODE_HASH_HEX.length, 64)
  const wasm = readFileSync(
    fileURLToPath(new URL('../../packages/contract-artifacts/dist/freeimg-social-object.wasm', import.meta.url)),
  )
  assert.equal(bytesToHex(blake3(wasm)), SOCIAL_WASM_CODE_HASH_HEX)
  assert.ok(wasm.length > 0)
  const viewWasm = readFileSync(
    fileURLToPath(new URL('../../packages/contract-artifacts/dist/freeimg-view-object.wasm', import.meta.url)),
  )
  assert.equal(bytesToHex(blake3(viewWasm)), VIEW_WASM_CODE_HASH_HEX)
  assert.ok(viewWasm.length > 0)

  const alice = keys('alice')
  const postParams = paramsFor.post(alice.publicKeyHex, 'post-1')
  const decoded = parseParams(postParams)
  assert.equal(decoded.kind, 'post')
  assert.deepEqual(decoded.args, [alice.publicKeyHex, 'post-1'])
  assert.throws(() => parseParams(new TextEncoder().encode(JSON.stringify([TAGS.post, 'bad', 'p']))), ProtocolError)
  assert.throws(() => parseParams(new TextEncoder().encode('[1]')), ProtocolError)
  assert.equal(voteShard(alice.publicKeyHex).length, 2)
  assert.equal(socialShard('tag', 'nature'), socialShard('tag', 'nature'))
  assert.notEqual(socialShard('tag', 'nature'), socialShard('tag', 'art'))
})

test('identity contract handles device grants and revision merges', async () => {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const root = keys('identity-root')
  const device = keys('identity-device')
  const grant = makeDeviceGrant(root.secretKey, root.publicKeyHex, device.publicKeyHex)
  const identity = await social.publishIdentity(root, {
    username: 'alice',
    displayName: 'Alice',
    bio: 'hello',
    links: ['https://example.org'],
    avatar: { kind: 'media', v: 1, binding: 'x', descriptor: 'y' },
    devices: [grant],
  })
  assert.equal(identity.state!.version, 1)
  assert.equal((await social.readIdentity(root.publicKeyHex))!.username, 'alice')

  const viaDevice = await social.updateIdentity(device, { root: root.publicKeyHex, bio: 'from device' })
  assert.equal((viaDevice.state as any).signer, device.publicKeyHex)
  assert.equal((await social.readIdentity(root.publicKeyHex))!.bio, 'from device')

  // A device key not granted by root cannot publish under the root identity.
  const mallory = keys('identity-mallory')
  const params = paramsFor.identity(root.publicKeyHex)
  assert.throws(
    () => buildIdentityState(params, { username: 'alice', signer: mallory.publicKeyHex, revision: 9 }, mallory),
    ProtocolError,
  )
  const forged = {
    version: 1,
    publicKey: root.publicKeyHex,
    username: 'alice',
    displayName: '',
    bio: '',
    links: [],
    devices: [],
    signer: mallory.publicKeyHex,
    revision: 9,
    signature: '0'.repeat(128),
  }
  assert.equal(validateStateBytes(params, new TextEncoder().encode(canonicalJson(forged))), false)

  // Revision 3 supersedes; stale revision 2 is ignored deterministically.
  const updated = await social.updateIdentity(root, {
    username: 'alice',
    displayName: 'Alice 3',
    bio: 'root again',
    devices: [grant],
  })
  const rev = (updated.state as any).revision
  assert.equal(rev, 3)
  const stale = buildIdentityState(params, { username: 'alice', revision: 2, devices: [grant] }, root)
  const merged = mergeStates(parseParams(params), new TextEncoder().encode(canonicalJson(updated.state)), [
    new TextEncoder().encode(canonicalJson(stale)),
  ])
  assert.equal((decodeState(params, merged).value as any).revision, 3)

  // Epoch-based device revocation: stale device revisions lose to a newer root epoch.
  const dev2 = keys('identity-device-2')
  const granted = await social.grantDevice(root, root.publicKeyHex, dev2.publicKeyHex)
  assert.equal((granted.state as any).deviceEpoch, 1)
  const viaDevice2 = await social.updateIdentity(dev2, { root: root.publicKeyHex, bio: 'via dev2' })
  assert.equal((viaDevice2.state as any).signer, dev2.publicKeyHex)
  const revoked = await social.revokeDevice(root, root.publicKeyHex, dev2.publicKeyHex)
  assert.equal((revoked.state as any).deviceEpoch, 2)
  assert.deepEqual(
    (revoked.state as any).devices.map((d: any) => d.key),
    [device.publicKeyHex],
  )
  await assert.rejects(
    () => social.updateIdentity(dev2, { root: root.publicKeyHex, bio: 'after revoke' }),
    ProtocolError,
  )
  // Even a much higher revision from the revoked epoch cannot beat the new epoch.
  const grant2 = makeDeviceGrant(root.secretKey, root.publicKeyHex, dev2.publicKeyHex, 1)
  const staleDevice = buildIdentityState(
    params,
    {
      username: 'alice',
      bio: 'stale device revision 999',
      devices: [grant2],
      deviceEpoch: 1,
      signer: dev2.publicKeyHex,
      revision: 999,
    },
    dev2,
  )
  const mergedRevoked = mergeStates(
    parseParams(params),
    new TextEncoder().encode(canonicalJson(revoked.state)),
    [new TextEncoder().encode(canonicalJson(staleDevice))],
  )
  const finalIdentity = decodeState(params, mergedRevoked).value as any
  assert.equal(finalIdentity.deviceEpoch, 2)
  assert.equal(finalIdentity.bio, 'via dev2')
  assert.equal(finalIdentity.signer, root.publicKeyHex)
})

test('post contract stores ordered media references and rejects tampering', async () => {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const alice = keys('post-alice')
  const ref = (binding: string) => ({ kind: 'media', v: 1, binding, descriptor: 'AA' })
  const published = await social.publishPost(alice, {
    title: 'Mountain Adventures',
    description: 'Two photos',
    tags: ['Travel', 'nature', 'travel'],
    items: [
      { id: 'img1', reference: ref('a'), width: 800, height: 600, caption: 'first', altText: 'mountain' },
      { id: 'img2', reference: ref('b'), kind: 'gif', width: 320, height: 240 },
    ],
    visibility: 'public',
    contentWarning: 'none',
  })
  assert.equal(published.postId.length > 0, true)
  const post = await social.readPost(alice.publicKeyHex, published.postId)
  assert.deepEqual(post!.tags, ['nature', 'travel'])
  assert.equal((post!.items as any[]).length, 2)
  assert.equal((post!.items as any[])[0].id, 'img1')

  const edited = await social.updatePost(alice, published.postId, { title: 'Mountain Adventures 2' })
  assert.equal((edited.state as any).revision, 2)
  assert.equal((await social.readPost(alice.publicKeyHex, published.postId))!.title, 'Mountain Adventures 2')

  const deleted = await social.deletePost(alice, published.postId)
  assert.equal((deleted.state as any).status, 'deleted')
  const deletedPost = await social.readPost(alice.publicKeyHex, published.postId)
  assert.equal(deletedPost!.status, 'deleted')

  // Tampering with the title after signing fails canonical validation.
  const bad = { ...deletedPost!, title: 'tampered' }
  assert.equal(validateStateBytes(paramsFor.post(alice.publicKeyHex, published.postId), new TextEncoder().encode(canonicalJson(bad))), false)
  // Unlisted posts are accepted and carry the flag.
  const unlisted = await social.publishPost(alice, {
    title: 'secret',
    items: [{ id: 'i', reference: ref('c'), width: 10, height: 10 }],
    visibility: 'unlisted',
  })
  assert.equal((await social.readPost(alice.publicKeyHex, unlisted.postId))!.visibility, 'unlisted')
})

test('new post publish goes straight to transport put without a pre-read', async () => {
  const base = new MemorySocialTransport()
  const calls: string[] = []
  const transport = {
    get: (params: Uint8Array) => {
      calls.push('get')
      return base.get(params)
    },
    put: (params: Uint8Array, state: Uint8Array, options?: { create?: boolean }) => {
      calls.push(options?.create ? 'put:create' : 'put')
      return base.put(params, state)
    },
    update: (params: Uint8Array, state: Uint8Array) => {
      calls.push('update')
      return base.update(params, state)
    },
  }
  const social = new FreeimgSocial(transport)
  const alice = keys('fast-post')
  await social.publishPost(alice, {
    title: 'Fast',
    items: [{ reference: { kind: 'media', v: 1, binding: 'a', descriptor: 'AA' }, width: 10, height: 10 }],
  })
  assert.deepEqual(calls, ['put:create'])
})

test('Freenet social create put skips the existence GET', async () => {
  const calls: string[] = []
  const client = {
    ws: { readyState: 1, close() {} },
    get: async () => {
      calls.push('get')
      throw new Error('missing')
    },
    put: async () => {
      calls.push('put')
      return {}
    },
    update: async () => {
      calls.push('update')
      return {}
    },
  }
  const transport = new FreenetSocialTransport({ wasm: new Uint8Array([1]), client: client as any })
  const alice = keys('create-fast-transport')
  const params = paramsFor.post(alice.publicKeyHex, 'post-create')
  const state = buildPostState(
    params,
    { title: 'Fast', items: [{ reference: { kind: 'media', v: 1, binding: 'a', descriptor: 'AA' }, width: 10, height: 10 }] },
    alice,
  )
  await transport.put(params, new TextEncoder().encode(canonicalJson(state)), { create: true })
  assert.deepEqual(calls, ['put'])
})

test('Freenet social put updates first and falls back to PUT without GET', async () => {
  const alice = keys('update-first-transport')
  const params = paramsFor.post(alice.publicKeyHex, 'post-update-first')
  const state = new TextEncoder().encode(
    canonicalJson(
      buildPostState(
        params,
        {
          title: 'Fast',
          items: [{ reference: { kind: 'media', v: 1, binding: 'a', descriptor: 'AA' }, width: 10, height: 10 }],
        },
        alice,
      ),
    ),
  )
  const make = (update: () => unknown) => {
    const calls: string[] = []
    const client = {
      ws: { readyState: 1, close() {} },
      get: async () => {
        calls.push('get')
        throw new Error('Contract not found')
      },
      update: async () => {
        calls.push('update')
        return update()
      },
      put: async () => {
        calls.push('put')
        return {}
      },
    }
    return { transport: new FreenetSocialTransport({ wasm: new Uint8Array([1]), client: client as any }), calls }
  }
  const existing = make(() => ({}))
  await existing.transport.put(params, state)
  assert.deepEqual(existing.calls, ['update'])

  const missing = make(() => {
    throw new Error('Contract not found')
  })
  await missing.transport.put(params, state)
  assert.deepEqual(missing.calls, ['update', 'put'])

  const missingParams = make(() => {
    throw new Error(
      'update error for contract X, reason: could not get the contract before applying; asking the client to retry',
    )
  })
  await missingParams.transport.put(params, state)
  assert.deepEqual(missingParams.calls, ['update', 'put'])

  const created = make(() => ({}))
  await created.transport.put(params, state, { create: true })
  assert.deepEqual(created.calls, ['put'])
})

test('social writes do not read contracts just to write them', async () => {
  const base = new MemorySocialTransport()
  const calls: string[] = []
  const transport = {
    get: (params: Uint8Array) => {
      calls.push('get')
      return base.get(params)
    },
    put: (params: Uint8Array, state: Uint8Array, options?: { create?: boolean }) => {
      calls.push(options?.create ? 'put:create' : 'put')
      return base.put(params, state)
    },
    update: (params: Uint8Array, state: Uint8Array) => {
      calls.push('update')
      return base.update(params, state)
    },
  }
  const social = new FreeimgSocial(transport)
  const alice = keys('write-no-get')
  await social.publishIdentity(alice, { username: 'alice' })
  await social.addComment(alice, 'post-a', { commentId: 'c1', content: 'hi' })
  const firstVote = await social.castVote(alice, 'post-a', 1)
  assert.equal(firstVote.revision, 1)
  const secondVote = await social.castVote(alice, 'post-a', -1)
  assert.equal(secondVote.revision, 2)
  assert.ok(calls.length > 0)
  assert.ok(calls.every((c) => c !== 'get'))

  // A known-fresh vote bucket writes directly with create, skipping UPDATE too.
  await social.castVote(alice, 'post-b', 1, 1, { create: true })
  assert.equal(calls.at(-1), 'put:create')
})

test('comments use CRDT record logs, replies and tombstones', async () => {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const alice = keys('comment-alice')
  const bob = keys('comment-bob')
  const slot = { epoch: 0, shard: '00', segment: '2026-12/00001' }
  const a = await social.addComment(alice, 'post-1', { commentId: 'c1', content: 'first' }, slot)
  const b = await social.addComment(bob, 'post-1', { commentId: 'c1', content: 'hello', parentId: `${alice.publicKeyHex}:c1` }, slot)
  assert.equal((a.record as any).postId, 'post-1')
  assert.equal((b.record as any).parentId, `${alice.publicKeyHex}:c1`)
  let page = await social.readCommentPage('post-1', slot)
  assert.equal(page.length, 2)
  const sorted = page.map((r) => `${r.authorId}/${r.commentId}`)
  assert.deepEqual(sorted, [...sorted].sort())

  // Edit bumps revision in place.
  const edited = await social.editComment(alice, 'post-1', 'c1', { content: 'edited' }, slot)
  assert.equal((edited.record as any).revision, 2)
  page = await social.readCommentPage('post-1', slot)
  assert.equal(page.find((r) => r.authorId === alice.publicKeyHex)!.content, 'edited')

  // Tombstone wipes content while keeping the key.
  await social.editComment(alice, 'post-1', 'c1', { deleted: true }, slot)
  page = await social.readCommentPage('post-1', slot)
  const tomb = page.find((r) => r.authorId === alice.publicKeyHex)!
  assert.equal(tomb.deleted, true)
  assert.equal(tomb.content, '')

  // A record signed for another post cannot enter this page.
  const wrongParams = commentPageParams('post-2', slot)
  const wrongRecord = await buildCommentRecordForTest(social, wrongParams, bob, 'post-2')
  await assert.rejects(() => social.putRecord(commentPageParams('post-1', slot), wrongRecord), ProtocolError)
})

async function buildCommentRecordForTest(_social: any, _params: Uint8Array, _key: any, _postId: string) {
  return buildCommentRecord(_params, { postId: _postId, content: 'other page' }, _key)
}

test('comment pages enforce the 512 KiB cap without dropping records', async () => {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const alice = keys('cap-alice')
  const slot = { epoch: 0, shard: '00', segment: '2026-12/00001' }
  const attachment = {
    kind: 'media',
    v: 1,
    binding: 'x'.repeat(1000),
    descriptor: 'y'.repeat(2800),
  }
  const big = 'x'.repeat(8000)
  let accepted = 0
  let err: unknown = null
  for (let i = 0; i < 80; i++) {
    try {
      await social.addComment(alice, 'cap-post', { commentId: `c${i}`, content: big, attachment }, slot)
      accepted++
    } catch (e) {
      err = e
      break
    }
  }
  assert.ok(accepted > 20 && accepted < 80, `accepted ${accepted}`)
  assert.ok(err instanceof ProtocolError && (err as ProtocolError).code === 'TOO_LARGE')
  const page = await social.readCommentPage('cap-post', slot)
  assert.equal(page.length, accepted)
})

test('votes are signed per voter, sharded and LWW by revision', async () => {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const voters = Array.from({ length: 6 }, (_, i) => keys('voter-' + i))
  const results = []
  for (const voter of voters) {
    results.push(await social.castVote(voter, 'post-1', 1))
  }
  const up = await social.castVote(voters[0], 'post-1', -1)
  assert.equal(up.revision, 2)
  const cancel = await social.castVote(voters[1], 'post-1', 0)
  assert.equal(cancel.revision, 2)
  const allRecords: any[] = []
  const seen = new Set<string>()
  for (const voter of voters) {
    const shard = voteShard(voter.publicKeyHex)
    if (seen.has(shard)) continue
    seen.add(shard)
    allRecords.push(...(await social.readVoteBucket('post-1', voter.publicKeyHex)))
  }
  const tally = tallyVotes(allRecords)
  assert.equal(tally.up, 4)
  assert.equal(tally.down, 1)
  assert.equal(tally.net, 3)
  // The SDK can read all 256 vote shards directly for a target.
  assert.deepEqual(await social.readVoteTally('post-1'), tally)

  // Shard mismatch is rejected at build time.
  const alice = voters[0]
  const wrongBucket = paramsFor.vote('post-1', voteShard(alice.publicKeyHex) === '00' ? '01' : '00')
  assert.throws(
    () => buildVoteRecord(wrongBucket, { targetId: 'post-1', value: 1, revision: 1 }, alice),
    ProtocolError,
  )
  // Target scope mismatch and forged signatures are rejected.
  assert.throws(
    () => buildVoteRecord(voteBucketParams('other', alice.publicKeyHex), { targetId: 'post-1', value: 1, revision: 1 }, alice),
    ProtocolError,
  )
  // Vote revision stale ignored by memory contract merge.
  const params = voteBucketParams('post-1', alice.publicKeyHex)
  const stale = buildVoteRecord(params, { targetId: 'post-1', value: 1, revision: 1 }, alice)
  const bytes = new TextEncoder().encode(canonicalJson({ version: 1, kind: 'vote', records: [stale] }))
  const merged = mergeStates(parseParams(params), await transport.get(params), [bytes])
  const rec = (decodeState(params, merged).value as any).records[0]
  assert.equal(rec.value, -1)
})


test('views are anonymous signed receipts, sharded and deduped by viewId', async () => {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const author = keys('view-author')
  const postId = `${author.publicKeyHex}:7AbC9dE`
  const viewerA = generateKeyPair()
  const viewerB = generateKeyPair()
  const first = await social.recordView(viewerA, postId, { viewedAt: 1000 })
  await social.recordView(viewerA, postId, { viewedAt: 2000 })
  await social.recordView(viewerB, postId, { viewedAt: 3000 })
  assert.deepEqual(await social.readViewCount(postId), { count: 3, viewers: 2 })

  // Replaying the same viewId does not create another receipt.
  const sizeBefore = transport.raw(first.params)?.length ?? 0
  await social.recordView(viewerA, postId, { viewId: first.viewId, viewedAt: 1000 })
  const sizeAfter = transport.raw(first.params)?.length ?? 0
  assert.equal(sizeAfter, sizeBefore)
  assert.equal((await social.readViewCount(postId)).count, 3)

  // A valid receipt cannot be replayed into a different segment.
  const stateBytes = transport.raw(first.params)!
  const params = parseParams(first.params)
  assert.equal(validateStateBytes(first.params, stateBytes), true)
  const otherSegment = viewPageParams(postId, { viewId: first.viewId, segment: '00002' })
  assert.equal(validateStateBytes(otherSegment, stateBytes), false)
  // Shard/target scope and signature are enforced.
  const otherShard = viewShard(first.viewId) === '00' ? '01' : '00'
  assert.throws(
    () => buildViewRecord(paramsFor.view(postId, 0, otherShard, '00001'), { viewId: first.viewId }, viewerA),
    ProtocolError,
  )
  assert.throws(
    () => buildViewRecord(viewPageParams(postId, { viewId: first.viewId }), { postId: 'other' }, viewerA),
    ProtocolError,
  )
  const forged = { ...(first.record as Record<string, unknown>), viewedAt: 9999 } as Record<string, unknown>
  assert.equal(
    validateStateBytes(
      first.params,
      new TextEncoder().encode(canonicalJson({ version: 1, kind: 'view', records: [forged] })),
    ),
    false,
  )
  assert.equal(params.kind, 'view')
})

test('journal, handle registry and social graph records', async () => {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const alice = keys('journal-alice')
  const bob = keys('journal-bob')
  const seg = '2026-12/00001'
  await social.appendJournal(alice, seg, {
    eventId: 'evt-1',
    type: 'post.created',
    target: 'post-1',
    timestamp: 1000,
    sequence: 1,
  })
  await social.appendJournal(alice, seg, {
    eventId: 'evt-2',
    type: 'post.updated',
    target: 'post-1',
    timestamp: 2000,
    sequence: 2,
  })
  const journal = await social.readJournal(alice.publicKeyHex, seg)
  assert.equal(journal.length, 2)
  assert.deepEqual(journal.map((e) => e.eventId), ['evt-1', 'evt-2'])

  await social.claimHandle('alice', alice, 1)
  await social.claimHandle('alice', bob, 1)
  const claims = await social.read(paramsFor.handle('alice'))
  const resolvedSpecific = resolveHandleClaim((claims as any).records, handleKey('alice', alice.publicKeyHex))
  assert.equal(resolvedSpecific!.owner, alice.publicKeyHex)
  const any = resolveHandleClaim((claims as any).records, 'alice')
  assert.ok(any && typeof any.owner === 'string')

  await social.setSocialEdge(alice, { targetType: 'user', targetId: bob.publicKeyHex, active: true })
  let edges = await social.readSocialEdges(alice.publicKeyHex, 'user', bob.publicKeyHex)
  assert.equal(edges.length, 1)
  assert.equal(edges[0].active, true)
  const unfollow = await social.setSocialEdge(alice, { targetType: 'user', targetId: bob.publicKeyHex, active: false })
  assert.equal(unfollow.revision, 2)
  edges = await social.readSocialEdges(alice.publicKeyHex, 'user', bob.publicKeyHex)
  assert.equal(edges[0].active, false)
  await social.setSocialEdge(alice, { targetType: 'tag', targetId: 'nature', active: true })
  assert.equal((await social.readSocialEdges(alice.publicKeyHex, 'tag', 'nature'))[0].active, true)
  // Block and mute relations are separate shards/keys from follow.
  await social.setSocialEdge(alice, {
    relation: 'block',
    targetType: 'user',
    targetId: bob.publicKeyHex,
    active: true,
  })
  await social.setSocialEdge(alice, {
    relation: 'mute',
    targetType: 'tag',
    targetId: 'politics',
    active: true,
  })
  assert.equal((await social.readSocialEdges(alice.publicKeyHex, 'user', bob.publicKeyHex, 'block'))[0].active, true)
  assert.equal((await social.readSocialEdges(alice.publicKeyHex, 'tag', 'politics', 'mute'))[0].active, true)
  assert.notEqual(socialShard('tag', 'nature'), socialShard('tag', 'nature', 'mute'))
  // A social record for another target cannot be injected into this bucket.
  const wrongParams = socialGraphParams(alice.publicKeyHex, 'tag', 'art')
  const wrong = buildSocialEdgeRecord(wrongParams, { targetType: 'tag', targetId: 'art', active: true }, alice)
  await assert.rejects(
    () => social.putRecord(socialGraphParams(alice.publicKeyHex, 'tag', 'nature'), wrong),
    ProtocolError,
  )
})

test('collections support public entries and encrypted private payloads', async () => {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const alice = keys('collection-alice')
  await social.publishCollection(alice, 'faves', {
    name: 'Favorites',
    description: 'saved posts',
    visibility: 'public',
    entries: [
      { postId: 'p2', addedAt: 2, position: 'b' },
      { postId: 'p1', addedAt: 1, position: 'a' },
    ],
  })
  const col = await social.readCollection(alice.publicKeyHex, 'faves')
  assert.equal(col!.name, 'Favorites')
  assert.deepEqual((col!.entries as any[]).map((e) => e.postId), ['p1', 'p2'])

  const privParams = paramsFor.collection(alice.publicKeyHex, 'private-folder')
  const priv = buildCollectionState(
    privParams,
    {
      name: 'Secret folder',
      description: 'hidden',
      visibility: 'private',
      entries: [{ postId: 'p3', addedAt: 3, position: 'a' }],
    },
    alice,
  )
  assert.equal(priv.name, '')
  assert.deepEqual(priv.entries, [])
  assert.ok(priv.encrypted)
  const opened = openPrivateCollection(
    alice.secretKey,
    alice.publicKeyHex,
    'private-folder',
    priv.encrypted as any,
  )
  assert.equal(opened.name, 'Secret folder')
  assert.equal(opened.entries[0].postId, 'p3')
  // Wrong owner/context fails authentication.
  assert.throws(
    () => openPrivateCollection(alice.secretKey, alice.publicKeyHex, 'other-folder', priv.encrypted as any),
    ProtocolError,
  )
  await social.putDocument(privParams, priv)
  assert.ok(await social.readCollection(alice.publicKeyHex, 'private-folder'))

  // Private collections can carry arbitrary encrypted personal lists (blocks/mutes).
  const blockList = buildCollectionState(
    paramsFor.collection(alice.publicKeyHex, 'blocks'),
    {
      visibility: 'private',
      entries: [{ type: 'block', userId: 'b'.repeat(64), addedAt: 10 }],
    },
    alice,
  )
  const openedList = openPrivateCollection(
    alice.secretKey,
    alice.publicKeyHex,
    'blocks',
    blockList.encrypted as any,
  )
  assert.equal(openedList.entries[0].userId, 'b'.repeat(64))
})

test('notifications, encrypted private inbox, moderation and release registry', async () => {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const alice = keys('inbox-alice')
  const bob = keys('inbox-bob')
  const mod = keys('moderator')

  await social.sendNotification(bob, '00001', {
    eventId: 'notif-1',
    recipientId: alice.publicKeyHex,
    type: 'comment',
    targetId: 'post-1',
  })
  // Same eventId from a different sender must not overwrite the first record.
  await social.sendNotification(mod, '00001', {
    eventId: 'notif-1',
    recipientId: alice.publicKeyHex,
    type: 'follow',
    targetId: mod.publicKeyHex,
  })
  const notifications = await social.readNotifications(alice.publicKeyHex, '00001')
  assert.equal(notifications.length, 2)
  assert.equal(notifications.filter((n) => n.senderId === bob.publicKeyHex).length, 1)
  assert.equal(notifications.filter((n) => n.senderId === mod.publicKeyHex).length, 1)

  await social.sendPrivateMessage(bob, '00001', {
    messageId: 'msg-1',
    recipientId: alice.publicKeyHex,
    plaintext: 'secret hello',
  })
  const inbox = await social.readPrivateInbox(alice, alice.publicKeyHex, '00001')
  assert.equal(inbox.length, 1)
  assert.equal(inbox[0].plaintext, 'secret hello')
  // Sender can decrypt its own sent message too.
  const sentView = await social.readPrivateInbox(bob, alice.publicKeyHex, '00001')
  assert.equal(sentView[0].plaintext, 'secret hello')
  // A third party cannot decrypt.
  const eve = keys('inbox-eve')
  assert.throws(
    () => decryptPrivateMessage(eve.secretKey, inbox[0].record as any),
    ProtocolError,
  )

  await social.putModerationRecord(mod, mod.publicKeyHex, {
    recordId: 'label-1',
    kind: 'label',
    targetId: 'post-1',
    label: 'hide',
  })
  await social.putModerationRecord(bob, mod.publicKeyHex, {
    recordId: 'report-1',
    kind: 'report',
    targetId: 'post-1',
    label: 'spam',
    reason: 'looks like spam',
  })
  await social.putModerationRecord(mod, mod.publicKeyHex, {
    recordId: 'filter-1',
    kind: 'filter',
    targetId: 'tag-spam',
    action: 'hide',
    reason: 'spam tag',
  })
  const modRecords = await social.readModeration(mod.publicKeyHex)
  assert.equal(modRecords.length, 3)
  const summary = summarizeModeration(modRecords)
  assert.equal(isTargetHidden(summary, 'post-1'), true)
  assert.equal(isTargetHidden(summary, 'tag-spam'), true)
  assert.equal(summary.reports.length, 1)
  assert.equal(summary.filters.length, 1)
  // Non-provider cannot sign labels in the provider's contract.
  await assert.rejects(
    () =>
      social.putModerationRecord(bob, mod.publicKeyHex, {
        kind: 'label',
        targetId: 'post-2',
        label: 'spam',
      }),
    ProtocolError,
  )

  await social.publishRelease(mod, 'fimgur-social-object', {
    currentVersion: 2,
    wasmHash: SOCIAL_WASM_CODE_HASH_HEX,
    migrations: [
      { from: 1, to: 2, wasmHash: SOCIAL_WASM_CODE_HASH_HEX },
    ],
  })
  const release = await social.readRelease('fimgur-social-object', mod.publicKeyHex)
  assert.equal(release!.currentVersion, 2)
  assert.equal((release!.migrations as any[]).length, 1)
  assert.deepEqual(resolveReleaseTarget(release!, 1), {
    version: 2,
    wasmHash: SOCIAL_WASM_CODE_HASH_HEX,
  })
  assert.deepEqual(resolveReleaseTarget(release!, 2), {
    version: 2,
    wasmHash: SOCIAL_WASM_CODE_HASH_HEX,
  })
  // Migration target may not exceed currentVersion.
  await assert.rejects(
    () =>
      social.publishRelease(mod, 'fimgur-social-object', {
        currentVersion: 2,
        wasmHash: SOCIAL_WASM_CODE_HASH_HEX,
        migrations: [{ from: 1, to: 3, wasmHash: SOCIAL_WASM_CODE_HASH_HEX }],
        revision: 2,
      }),
    ProtocolError,
  )
})

test('discovery index and trend score helper', async () => {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const alice = keys('discovery-alice')
  const indexer = keys('discovery-indexer')
  const bucket = '2026-12-30'
  const params = paramsFor.discovery('latest', indexer.publicKeyHex, bucket, '00')
  const score = trendingScoreMilli(10, 1, 4, 12)
  assert.ok(score > 0)
  await social.publishDiscoveryIndex(indexer, params, {
    entries: [
      {
        postId: 'p2',
        authorId: alice.publicKeyHex,
        title: 'Second',
        tags: ['b', 'a'],
        createdAt: 2000,
        postRevision: 1,
        scoreEstimate: score,
      },
      {
        postId: 'p1',
        authorId: alice.publicKeyHex,
        title: 'First',
        tags: ['a'],
        createdAt: 1000,
        postRevision: 1,
        scoreEstimate: 0,
      },
    ],
  })
  const state = await social.readDiscoveryIndex(params)
  assert.equal((state!.entries as any[]).length, 2)
  assert.deepEqual((state!.entries as any[]).map((e) => e.postId), ['p1', 'p2'])
  // An index state signed by a different publisher key is rejected.
  const wrongParams = paramsFor.discovery('latest', alice.publicKeyHex, bucket, '00')
  await assert.rejects(
    () =>
      social.publishDiscoveryIndex(indexer, wrongParams, {
        entries: [],
      }),
    ProtocolError,
  )
})

test('global public feed is multi-writer, day/shard scoped and LWW with tombstones', async () => {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const alice = keys('feed-alice')
  const shard = publicFeedShard(alice.publicKeyHex)
  assert.ok(publicFeedShards().includes(shard))
  let bob = keys('feed-bob-0')
  for (let i = 1; publicFeedShard(bob.publicKeyHex) !== shard; i++) {
    bob = keys('feed-bob-' + i)
    assert.ok(i < 100)
  }
  const day = '2026-12-30'
  const createdAt = Date.parse(day + 'T12:00:00Z')
  assert.equal(publicFeedDay(createdAt), day)
  const params = paramsFor.publicFeed(day, shard)

  const a = await social.publishPublicFeedEntry(alice, {
    postId: 'p1',
    title: 'Alice',
    tags: ['art'],
    thumbnail: { kind: 'media', v: 1, binding: 'x', descriptor: 'y' },
    createdAt,
    postRevision: 1,
  })
  const b = await social.publishPublicFeedEntry(bob, {
    postId: 'p2',
    title: 'Bob',
    tags: ['Nature', 'art'],
    createdAt,
    postRevision: 1,
  })
  assert.equal(publicFeedShard(bob.publicKeyHex), shard)
  const state = await social.read(params)
  const records = state!.records as any[]
  assert.equal(records.length, 2)
  assert.deepEqual(records.map((r) => `${r.authorId}/${r.postId}`), [...records].map((r) => `${r.authorId}/${r.postId}`).sort())
  assert.deepEqual(b.record!.tags, ['art', 'nature'])

  // Records are bound to their day+shard contract scope.
  const otherShard = publicFeedShards().find((s) => s !== shard)!
  await assert.rejects(() => social.putRecord(paramsFor.publicFeed(day, otherShard), a.record!), ProtocolError)
  await assert.rejects(() => social.putRecord(paramsFor.publicFeed('2026-12-31', shard), a.record!), ProtocolError)
  // Another author cannot sign a record under Alice's authorId.
  await assert.rejects(
    () =>
      social.publishPublicFeedEntry(bob, {
        postId: 'p1',
        authorId: alice.publicKeyHex,
        title: 'Alice',
        tags: ['art'],
        createdAt,
        postRevision: 1,
        revision: 2,
      }),
    ProtocolError,
  )
  // Tampering with a signed entry is rejected.
  assert.equal(
    validateStateBytes(
      params,
      new TextEncoder().encode(
        canonicalJson({ version: 1, kind: 'public-feed', records: [{ ...a.record, title: 'tampered' }] }),
      ),
    ),
    false,
  )

  // Tombstone bumps revision; stale replay does not resurrect the post.
  await social.publishPublicFeedEntry(alice, {
    postId: 'p1',
    title: 'Alice',
    tags: ['art'],
    createdAt,
    postRevision: 2,
    deleted: true,
    revision: 2,
  })
  await social.putRecord(params, a.record!)
  const after = (await social.read(params))!.records as any[]
  const aliceRec = after.find((r) => r.authorId === alice.publicKeyHex)!
  assert.equal(aliceRec.revision, 2)
  assert.equal(aliceRec.deleted, true)
  const merged = mergePublicFeedRecords(await social.readPublicFeedDay(day))
  assert.equal(merged.length, 1)
  assert.equal(merged[0].postId, 'p2')
})

test('comment projections: top/best ordering and mentions', () => {
  const records = [
    { commentId: 'a', authorId: 'x', content: 'older', createdAt: 10 },
    { commentId: 'b', authorId: 'x', content: 'newer', createdAt: 20 },
    { commentId: 'c', authorId: 'x', content: 'best', createdAt: 5 },
  ]
  const scores = new Map([
    ['a', { up: 1, down: 0, net: 1, voters: 1 }],
    ['b', { up: 3, down: 0, net: 3, voters: 3 }],
    ['c', { up: 10, down: 1, net: 9, voters: 11 }],
  ])
  assert.equal(sortComments(records, 'new')[0].commentId, 'b')
  assert.equal(
    sortComments(records, 'top', (r) => (scores.has(r.commentId as string) ? (scores.get(r.commentId as string) as any).net : 0))[0]
      .commentId,
    'c',
  )
  assert.equal(
    sortComments(records, 'best', (r) =>
      scores.has(r.commentId as string) ? bestCommentScore(scores.get(r.commentId as string) as any) : 0,
    )[0].commentId,
    'c',
  )
  assert.ok(commentScore({ up: 2, down: 1, net: 1, voters: 3 }) === 1)
  assert.deepEqual(extractMentions('hi @alice_1 and @bob~7f3a, email a@b.com'), ['alice_1', 'bob~7f3a'])
})

test('record-log merge is commutative across concurrent writers', () => {
  const alice = keys('merge-alice')
  const bob = keys('merge-bob')
  const params = commentPageParams('post-merge', { epoch: 0, shard: '00', segment: '00001' })
  const p = parseParams(params)
  const a = buildCommentRecord(params, { commentId: 'a1', postId: 'post-merge', content: 'from a', createdAt: 10 }, alice)
  const b = buildCommentRecord(params, { commentId: 'b1', postId: 'post-merge', content: 'from b', createdAt: 5 }, bob)
  const sa = new TextEncoder().encode(canonicalJson({ version: 1, kind: 'comment', records: [a] }))
  const sb = new TextEncoder().encode(canonicalJson({ version: 1, kind: 'comment', records: [b] }))
  const ab = mergeStates(p, sa, [sb])
  const ba = mergeStates(p, sb, [sa])
  assert.deepEqual(ab, ba)
  const merged = decodeState(params, ab).value as any
  assert.equal(merged.records.length, 2)
  const again = mergeStates(p, ab, [sb])
  assert.deepEqual(again, ab)
  assert.equal(CAPS.comment, 512 * 1024)
})

test('Freenet transport retries once after a closed websocket', async () => {
  let connects = 0
  const closed = {
    ws: { readyState: 1, close() { this.readyState = 3 } },
    get: async () => {
      throw new Error('Connection closed: 1006')
    },
  }
  const fresh = { ws: { readyState: 1, close() {} }, get: async () => 42 }
  const transport = new FreenetSocialTransport({
    wasm: new Uint8Array([1]),
    connect: async () => (++connects === 1 ? closed : fresh),
  })
  assert.equal(await transport.serialize((c) => c.get({})), 42)
  assert.equal(connects, 2)
})
