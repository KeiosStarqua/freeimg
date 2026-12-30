// Multi-peer / multi-connection stress and verification for the Freeimg Social
// Protocol against real isolated local Freenet peers.
//
// Usage: node tests/protocol/stress.ts
// Spawns 2 isolated `freenet local` peers, kills them in finally, and exits
// non-zero if any check fails.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as sleep } from 'node:timers/promises'
import { blake3 } from '@noble/hashes/blake3.js'
import { peer } from '../../tools/lab/peer.ts'
import {
  CAPS,
  FreeimgSocial,
  FreenetSocialTransport,
  ProtocolError,
  SOCIAL_WASM_CODE_HASH,
  SOCIAL_WASM_CODE_HASH_HEX,
  buildCommentRecord,
  buildDiscoveryState,
  buildIdentityState,
  bytesToHex,
  canonicalBytes,
  canonicalJson,
  decodeState,
  decryptPrivateMessage,
  editPostState,
  handleKey,
  isTargetHidden,
  keyPairFromSeed,
  makeDeviceGrant,
  mergeStates,
  openFreenetWs,
  openPrivateCollection,
  paramsFor,
  parseParams,
  resolveReleaseTarget,
  sha256Bytes,
  socialGraphParams,
  summarizeModeration,
  trendingScoreMilli,
  voteShard,
} from '../../packages/protocol/src/index.ts'
import { commentPageParams } from '../../packages/protocol/src/params.ts'

const PORT_A = Number(process.env.STRESS_PEER_A_PORT || 18993)
const PORT_B = Number(process.env.STRESS_PEER_B_PORT || 18994)

const wasm = new Uint8Array(
  readFileSync(
    fileURLToPath(
      new URL('../../packages/contract-artifacts/dist/freeimg-social-object.wasm', import.meta.url),
    ),
  ),
)
if (bytesToHex(blake3(wasm)) !== SOCIAL_WASM_CODE_HASH_HEX) {
  throw Error('artifact wasm hash does not match SOCIAL_WASM_CODE_HASH_HEX')
}

const seedKey = (label: string) =>
  keyPairFromSeed(sha256Bytes(new TextEncoder().encode(label)))
const ref = (label: string) => ({
  kind: 'media',
  v: 1,
  binding: `binding-${label}`,
  descriptor: `descriptor-${label}`,
})

const wire = {
  A: { get: 0, put: 0, update: 0, errors: 0, misses: 0, ms: 0 },
  B: { get: 0, put: 0, update: 0, errors: 0, misses: 0, ms: 0 },
}
const transports: FreenetSocialTransport[] = []

function makeTransport(peerName: 'A' | 'B', port: number, timeoutMs = 5000) {
  const transport = new FreenetSocialTransport({
    wasm,
    wasmHash: SOCIAL_WASM_CODE_HASH,
    connect: async () => {
      const client: any = await openFreenetWs(
        `ws://127.0.0.1:${port}/v1/contract/command`,
        { timeoutMs: 9000 },
      )
      for (const method of ['get', 'put', 'update'] as const) {
        const original = client[method].bind(client)
        client[method] = async (...args: any[]) => {
          const started = performance.now()
          wire[peerName][method]++
          try {
            return await original(...args)
          } catch (e: any) {
            if (/missing contract|not found/i.test(String(e?.message || e))) wire[peerName].misses++
            else wire[peerName].errors++
            throw e
          } finally {
            wire[peerName].ms += performance.now() - started
          }
        }
      }
      return client
    },
    timeoutMs,
  })
  transports.push(transport)
  return transport
}

function counterSnapshot() {
  const copy = (x: typeof wire.A) => ({ ...x })
  return { A: copy(wire.A), B: copy(wire.B) }
}
function counterDelta(before: ReturnType<typeof counterSnapshot>) {
  const part = (name: 'A' | 'B') => {
    const a = wire[name]
    const b = before[name]
    return {
      get: a.get - b.get,
      put: a.put - b.put,
      update: a.update - b.update,
      errors: a.errors - b.errors,
      misses: a.misses - b.misses,
      ms: Math.round(a.ms - b.ms),
    }
  }
  return { A: part('A'), B: part('B') }
}

const results: { name: string; ok: boolean; ms: number; detail: string; error?: string }[] = []
async function step(name: string, fn: () => Promise<string | void>) {
  const before = counterSnapshot()
  const started = performance.now()
  try {
    const detail = await fn()
    const ms = Math.round(performance.now() - started)
    const d = counterDelta(before)
    results.push({ name, ok: true, ms, detail: detail || '' })
    console.log(
      `PASS ${name} (${ms}ms) wireA[g=${d.A.get} p=${d.A.put} u=${d.A.update} miss=${d.A.misses} err=${d.A.errors}] wireB[g=${d.B.get} p=${d.B.put} u=${d.B.update} miss=${d.B.misses} err=${d.B.errors}]${detail ? ' — ' + detail : ''}`,
    )
  } catch (e: any) {
    const ms = Math.round(performance.now() - started)
    const d = counterDelta(before)
    results.push({ name, ok: false, ms, detail: '', error: String(e?.stack || e) })
    console.log(
      `FAIL ${name} (${ms}ms) wireA[g=${d.A.get} p=${d.A.put} u=${d.A.update} miss=${d.A.misses} err=${d.A.errors}] wireB[g=${d.B.get} p=${d.B.put} u=${d.B.update} miss=${d.B.misses} err=${d.B.errors}] — ${e?.message || e}`,
    )
  }
}

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw Error(message)
}
function assertSettledFulfilled<T>(settled: PromiseSettledResult<T>[], label: string) {
  const failed = settled.filter((r): r is PromiseRejectedResult => r.status === 'rejected')
  if (failed.length) {
    throw Error(
      `${label}: ${failed.length}/${settled.length} failed: ` +
        failed.slice(0, 3).map((r) => String(r.reason?.message || r.reason)).join(' | '),
    )
  }
}
function stats(values: number[]) {
  if (!values.length) return 'n/a'
  const avg = values.reduce((a, b) => a + b, 0) / values.length
  return `avg=${avg.toFixed(1)}ms min=${Math.min(...values).toFixed(1)}ms max=${Math.max(...values).toFixed(1)}ms`
}

const sizeObs = new Map<string, { bytes: number; label: string }>()
function noteSize(kind: keyof typeof CAPS, bytes: number, label: string) {
  const prev = sizeObs.get(kind)
  if (!prev || bytes > prev.bytes) sizeObs.set(kind, { bytes, label })
  return bytes
}
async function measure(
  social: FreeimgSocial,
  params: Uint8Array,
  kind: keyof typeof CAPS,
  label: string,
) {
  const bytes = await social.readBytes(params)
  check(bytes, `missing state for ${label}`)
  return noteSize(kind, bytes.length, label)
}

function withDeadline<T>(promise: Promise<T>, ms: number): Promise<{ deadline: true } | { deadline: false; result: PromiseSettledResult<T> }> {
  return new Promise((resolve) => {
    let done = false
    const timer = setTimeout(() => {
      if (done) return
      done = true
      resolve({ deadline: true })
    }, ms)
    timer.unref?.()
    promise.then(
      (value) => {
        if (done) return
        done = true
        clearTimeout(timer)
        resolve({ deadline: false, result: { status: 'fulfilled', value } })
      },
      (reason) => {
        if (done) return
        done = true
        clearTimeout(timer)
        resolve({ deadline: false, result: { status: 'rejected', reason } })
      },
    )
  })
}

const dirA = mkdtempSync(join(tmpdir(), 'freeimg-stress-peer-a-'))
const dirB = mkdtempSync(join(tmpdir(), 'freeimg-stress-peer-b-'))
let nodeA: any
let nodeB: any
let cleaned = false

function stopNode(node: any): Promise<void> {
  if (!node || node.exitCode !== null || node.signalCode !== null) return Promise.resolve()
  return new Promise((resolve) => {
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(() => {
      try {
        node.kill('SIGKILL')
      } catch {}
      done()
    }, 1500)
    timer.unref?.()
    node.once('exit', done)
    try {
      node.kill('SIGKILL')
    } catch {
      done()
    }
  })
}

async function cleanup() {
  if (cleaned) return
  cleaned = true
  for (const t of transports) {
    try {
      t.reset()
    } catch {}
  }
  await Promise.all([stopNode(nodeA), stopNode(nodeB)])
  rmSync(dirA, { recursive: true, force: true })
  rmSync(dirB, { recursive: true, force: true })
}

const guard = setTimeout(async () => {
  console.error('FAIL global timeout guard fired (>85s)')
  await cleanup().catch(() => {})
  process.exit(1)
}, 85_000)
guard.unref?.()

// Deterministic keys.
const alice = seedKey('stress-alice')
const bob = seedKey('stress-bob')
const carol = seedKey('stress-carol')
const mod = seedKey('stress-mod')
const indexer = seedKey('stress-indexer')
const eve = seedKey('stress-eve')
const dev1 = seedKey('stress-device-1')
const dev2 = seedKey('stress-device-2')
const voters = Array.from({ length: 30 }, (_, i) => seedKey(`stress-voter-${i}`))

let fatal: unknown = null
try {
  console.log(`spawning isolated peers on ports ${PORT_A} and ${PORT_B}`)
  nodeA = await peer(dirA, PORT_A)
  nodeB = await peer(dirB, PORT_B)
  console.log(`peers ready: A pid=${nodeA.pid} dir=${dirA}; B pid=${nodeB.pid} dir=${dirB}`)

  const txA = [
    makeTransport('A', PORT_A, 5000),
    makeTransport('A', PORT_A, 5000),
    makeTransport('A', PORT_A, 5000),
  ]
  const txB = [makeTransport('B', PORT_B, 3000)]
  const socialsA = txA.map((tx) => new FreeimgSocial(tx))
  const socialsB = txB.map((tx) => new FreeimgSocial(tx))
  const cliA = socialsA[0]
  const cliA2 = socialsA[1]
  const cliA3 = socialsA[2]

  await step('identity: create/update, device grant/revoke epochs, stale epoch ignored', async () => {
    const idParams = paramsFor.identity(alice.publicKeyHex)
    await cliA.publishIdentity(alice, {
      username: 'alice',
      displayName: 'Alice',
      bio: 'original',
      links: ['https://example.org'],
    })
    await cliA2.updateIdentity(alice, { bio: 'updated by root' })
    await cliA.grantDevice(alice, alice.publicKeyHex, dev1.publicKeyHex)
    await cliA3.updateIdentity(dev1, { root: alice.publicKeyHex, bio: 'updated via dev1' })
    await cliA2.grantDevice(alice, alice.publicKeyHex, dev2.publicKeyHex)
    await cliA.revokeDevice(alice, alice.publicKeyHex, dev2.publicKeyHex)

    const identity: any = await cliA2.readIdentity(alice.publicKeyHex)
    check(identity && identity.deviceEpoch === 3, `expected deviceEpoch 3, got ${identity?.deviceEpoch}`)
    check(identity.bio === 'updated via dev1', `unexpected bio ${identity.bio}`)
    check(
      Array.isArray(identity.devices) &&
        identity.devices.length === 1 &&
        identity.devices[0].key === dev1.publicKeyHex,
      'revoked device list mismatch',
    )

    let rejectedAfterRevoke = false
    try {
      await cliA3.updateIdentity(dev2, { root: alice.publicKeyHex, bio: 'after revoke' })
    } catch (e) {
      rejectedAfterRevoke = e instanceof ProtocolError
    }
    check(rejectedAfterRevoke, 'revoked device update should fail with ProtocolError')

    // A stale signed-doc state with higher revision but lower deviceEpoch must lose.
    const staleGrant = makeDeviceGrant(alice.secretKey, alice.publicKeyHex, dev2.publicKeyHex, 2)
    const stale = buildIdentityState(
      idParams,
      {
        username: 'alice',
        bio: 'stale epoch 2 revision 99',
        devices: [staleGrant],
        deviceEpoch: 2,
        signer: dev2.publicKeyHex,
        revision: 99,
      },
      dev2,
    )
    await cliA.transport.update(idParams, canonicalBytes(stale))
    const afterStale: any = await cliA3.readIdentity(alice.publicKeyHex)
    check(afterStale.deviceEpoch === 3, `stale state downgraded epoch to ${afterStale.deviceEpoch}`)
    check(afterStale.bio === 'updated via dev1', `stale state changed bio to ${afterStale.bio}`)

    const bytes = await measure(cliA2, idParams, 'identity', 'identity')
    return `epoch=${afterStale.deviceEpoch} rev=${afterStale.revision} bytes=${bytes}`
  })

  await step('posts: 8 publishes, edits, delete, concurrent signed-doc LWW', async () => {
    const postIds = Array.from({ length: 8 }, (_, i) => `stress-post-${i}`)
    const publishTimes: number[] = []
    for (let i = 0; i < postIds.length; i++) {
      const started = performance.now()
      await cliA.publishPost(
        alice,
        {
          title: `Stress post ${i}`,
          description: `description ${i}`,
          tags: ['stress', `tag${i % 3}`],
          items: [{ id: 'img1', reference: ref(`post-${i}`), kind: 'image', width: 800, height: 600 }],
        },
        { postId: postIds[i] },
      )
      publishTimes.push(performance.now() - started)
    }
    await cliA.updatePost(alice, postIds[0], { title: 'Stress post 0 edited' })
    await cliA2.updatePost(alice, postIds[1], { description: 'edited desc 1' })
    await cliA3.deletePost(alice, postIds[7])

    for (const social of socialsA) {
      const p0: any = await social.readPost(alice.publicKeyHex, postIds[0])
      const p7: any = await social.readPost(alice.publicKeyHex, postIds[7])
      check(p0?.title === 'Stress post 0 edited', `post0 edit not visible: ${p0?.title}`)
      check(p7?.status === 'deleted', `post7 not deleted: ${p7?.status}`)
      check(p0.revision === 2, `post0 revision ${p0.revision}`)
    }

    // Concurrent signed-doc LWW on the same post: same revision, canonical max wins.
    const p2Params = paramsFor.post(alice.publicKeyHex, postIds[2])
    const prev: any = await cliA.readPost(alice.publicKeyHex, postIds[2])
    const updatedAt = Math.max(Number(prev.updatedAt) + 1000, Date.now() + 1000)
    const nextA = canonicalBytes(editPostState(p2Params, prev, { title: 'Race A', updatedAt }, alice))
    const nextB = canonicalBytes(editPostState(p2Params, prev, { title: 'Race B', updatedAt }, alice))
    const settled = await Promise.allSettled([
      cliA.transport.update(p2Params, nextA),
      cliA2.transport.update(p2Params, nextB),
    ])
    assertSettledFulfilled(settled, 'post concurrent signed-doc update')
    const expectedPost: any = decodeState(
      p2Params,
      mergeStates(parseParams(p2Params), null, [nextA, nextB]),
    ).value
    const expectedTitle = expectedPost.title as string
    for (const social of socialsA) {
      const got: any = await social.readPost(alice.publicKeyHex, postIds[2])
      check(got?.title === expectedTitle, `post LWW divergence: ${got?.title} != ${expectedTitle}`)
      check(got.revision === 2, `post LWW revision ${got.revision}`)
    }
    const bytes = await measure(cliA, p2Params, 'post', 'post')
    return `8 posts, publish ${stats(publishTimes)}, LWW winner="${expectedTitle}", bytes=${bytes}`
  })

  await step('journal: append + read entries', async () => {
    const seg = '2026-12/00001'
    for (let i = 1; i <= 4; i++) {
      await cliA.appendJournal(alice, seg, {
        eventId: `evt-${i}`,
        type: i === 1 ? 'post.created' : 'post.updated',
        target: 'stress-post-0',
        timestamp: 1000 + i,
        sequence: i,
      })
    }
    const entries = await cliA2.readJournal(alice.publicKeyHex, seg)
    check(entries.length === 4, `expected 4 journal entries, got ${entries.length}`)
    const bytes = await measure(cliA3, paramsFor.journal(alice.publicKeyHex, seg), 'journal', 'journal')
    return `entries=${entries.length} bytes=${bytes}`
  })

  await step('handle: concurrent claims on same handle + resolve', async () => {
    const params = paramsFor.handle('alice')
    const settled = await Promise.allSettled([
      socialsA[0].claimHandle('alice', alice, 1),
      socialsA[1].claimHandle('alice', bob, 1),
      socialsA[2].claimHandle('alice', carol, 2),
    ])
    assertSettledFulfilled(settled, 'concurrent handle claims')
    const state: any = await socialsA[1].read(params)
    check(state?.records?.length === 3, `expected 3 handle claims, got ${state?.records?.length}`)
    const specific: any = await socialsA[2].resolveHandle(
      'alice',
      handleKey('alice', alice.publicKeyHex),
    )
    check(specific?.owner === alice.publicKeyHex, 'specific handle resolve failed')
    const top: any = await socialsA[0].resolveHandle('alice')
    check(top?.owner === carol.publicKeyHex && top?.revision === 2, 'highest handle revision resolve failed')
    const bytes = await measure(cliA, params, 'handle', 'handle')
    return `claims=3 topOwner=carol rev=${top.revision} bytes=${bytes}`
  })

  await step('comments: concurrent pages, replies, edits, tombstones, LWW converge', async () => {
    const postId = 'stress-comment-post'
    const slot0 = { epoch: 0, shard: '00', segment: '2026-12/00001' }
    const slot1 = { epoch: 0, shard: '00', segment: '2026-12/00002' }
    const params0 = commentPageParams(postId, slot0)
    const params1 = commentPageParams(postId, slot1)
    const authors = [alice, bob, carol]
    // Seed each new contract once so the concurrency below exercises parallel
    // UPDATE merging (concurrent first PUT to the same fresh key can stall a
    // Freenet request until client timeout; that race is tested in handle).
    await cliA.addComment(
      authors[0],
      postId,
      { commentId: 'c0', content: 'comment 0', createdAt: 1000 },
      slot0,
    )
    const initialTimes: number[] = []
    const initial = Array.from({ length: 5 }, (_, j) => {
      const i = j + 1
      const started = performance.now()
      return socialsA[i % 3]
        .addComment(
          authors[i % 3],
          postId,
          { commentId: `c${i}`, content: `comment ${i}`, createdAt: 1000 + i },
          slot0,
        )
        .then((r) => {
          initialTimes.push(performance.now() - started)
          return r
        })
    })
    assertSettledFulfilled(await Promise.allSettled(initial), 'concurrent initial comments')
    await cliA2.addComment(
      bob,
      postId,
      { commentId: 'p1-0', content: 'page 2 from bob', createdAt: 1300 },
      slot1,
    )

    const replies = await Promise.allSettled([
      socialsA[0].addComment(
        bob,
        postId,
        {
          commentId: 'r0',
          content: 'reply to c0',
          parentId: `${alice.publicKeyHex}:c0`,
          createdAt: 1100,
        },
        slot0,
      ),
      socialsA[1].addComment(
        carol,
        postId,
        {
          commentId: 'r1',
          content: 'reply to r0',
          parentId: `${bob.publicKeyHex}:r0`,
          createdAt: 1200,
        },
        slot0,
      ),
      socialsA[2].addComment(
        carol,
        postId,
        { commentId: 'p1-1', content: 'page 2 from carol', createdAt: 1400 },
        slot1,
      ),
    ])
    assertSettledFulfilled(replies, 'concurrent replies/page2')

    const edits = await Promise.allSettled([
      socialsA[1].editComment(bob, postId, 'c1', { content: 'bob edited' }, slot0),
      socialsA[2].editComment(carol, postId, 'c2', { deleted: true }, slot0),
    ])
    assertSettledFulfilled(edits, 'parallel comment edit + tombstone')

    // Same comment, same revision, two concurrent clients: canonical max must win everywhere.
    const raceA = buildCommentRecord(
      params0,
      {
        commentId: 'c0',
        postId,
        content: 'alice race A',
        revision: 2,
        createdAt: 1000,
        updatedAt: 5000,
      },
      alice,
    )
    const raceB = buildCommentRecord(
      params0,
      {
        commentId: 'c0',
        postId,
        content: 'alice race B',
        revision: 2,
        createdAt: 1000,
        updatedAt: 5000,
      },
      alice,
    )
    const candA = canonicalBytes({ version: 1, kind: 'comment', records: [raceA] })
    const candB = canonicalBytes({ version: 1, kind: 'comment', records: [raceB] })
    const race = await Promise.allSettled([
      cliA.transport.update(params0, candA),
      cliA2.transport.update(params0, candB),
    ])
    assertSettledFulfilled(race, 'concurrent same-comment LWW update')
    const expectedLog: any = decodeState(
      params0,
      mergeStates(parseParams(params0), null, [candA, candB]),
    ).value
    const expectedC0 = expectedLog.records[0].content as string

    const snapshots: string[] = []
    for (const social of socialsA) {
      const page0: any[] = await social.readCommentPage(postId, slot0)
      const page1: any[] = await social.readCommentPage(postId, slot1)
      check(page0.length === 8, `page0 expected 8 records, got ${page0.length}`)
      check(page1.length === 2, `page1 expected 2 records, got ${page1.length}`)
      const c0 = page0.find((r) => r.commentId === 'c0')
      const c1 = page0.find((r) => r.commentId === 'c1')
      const c2 = page0.find((r) => r.commentId === 'c2')
      const r1 = page0.find((r) => r.commentId === 'r1')
      check(c0?.content === expectedC0 && c0.revision === 2, `c0 LWW mismatch: ${c0?.content}`)
      check(c1?.content === 'bob edited' && c1.revision === 2, `c1 edit mismatch: ${c1?.content}`)
      check(c2?.deleted === true && c2.content === '', 'c2 tombstone mismatch')
      check(r1?.parentId === `${bob.publicKeyHex}:r0`, 'r1 parent mismatch')
      snapshots.push(canonicalJson({ page0, page1 }))
    }
    check(
      snapshots.every((s) => s === snapshots[0]),
      'comment state did not converge across clients',
    )
    await measure(cliA, params0, 'comment', 'comment page0')
    await measure(cliA2, params1, 'comment', 'comment page1')
    return `page0=8 page1=2 clients=3 initialAdds[${stats(initialTimes)}] c0Winner="${expectedC0}"`
  })

  await step('votes: 30 voters across shards, concurrent writes, revisions, full tally', async () => {
    const targetId = 'stress-vote-target'
    const expected = new Map<string, number>()
    const initialCalls: Promise<unknown>[] = []
    const initialTimes: number[] = []
    for (let i = 0; i < voters.length; i++) {
      const value = i % 5 === 0 ? -1 : i % 9 === 0 ? 0 : 1
      expected.set(voters[i].publicKeyHex, value)
      const started = performance.now()
      initialCalls.push(
        socialsA[i % 3].castVote(voters[i], targetId, value).then((r) => {
          initialTimes.push(performance.now() - started)
          return r
        }),
      )
    }
    assertSettledFulfilled(await Promise.allSettled(initialCalls), 'initial concurrent votes')

    const updateIdxs = [0, 1, 2, 7, 13, 18]
    const revCalls = updateIdxs.map((idx, j) => {
      const voter = voters[idx]
      const prev = expected.get(voter.publicKeyHex)!
      const next = prev === 1 ? -1 : 1
      expected.set(voter.publicKeyHex, next)
      return socialsA[j % 3].castVote(voter, targetId, next, 2)
    })
    assertSettledFulfilled(await Promise.allSettled(revCalls), 'vote revision updates')

    // Stale revision 1 must be ignored by contract LWW after revision 2.
    const first = voters[0]
    const finalFirst = expected.get(first.publicKeyHex)!
    await socialsA[1].castVote(first, targetId, finalFirst === 1 ? -1 : 1, 1)

    const shards = [...new Set(voters.map((v) => voteShard(v.publicKeyHex)))]
    const tallyStarted = performance.now()
    const tally = await cliA.readVoteTally(targetId)
    const tallyMs = performance.now() - tallyStarted
    let up = 0
    let down = 0
    for (const value of expected.values()) {
      if (value === 1) up++
      else if (value === -1) down++
    }
    const want = { up, down, net: up - down, voters: voters.length }
    check(JSON.stringify(tally) === JSON.stringify(want), `tally mismatch: got ${JSON.stringify(tally)} want ${JSON.stringify(want)}`)

    await Promise.all(
      shards.map((shard, i) =>
        measure(
          socialsA[i % 3],
          paramsFor.vote(targetId, shard),
          'vote',
          `vote shard ${shard}`,
        ),
      ),
    )
    return `voters=30 shardsUsed=${shards.length} tally=${JSON.stringify(tally)} initialVotes[${stats(initialTimes)}] readTally=${tallyMs.toFixed(1)}ms (256 GETs)`
  })

  await step('discovery: latest/tag/trending/top/search + near-cap state', async () => {
    const bucket = '2026-12-30'
    const shard = '00'
    const makeEntries = (prefix: string, count: number) =>
      Array.from({ length: count }, (_, i) => ({
        postId: `${prefix}-${String(i).padStart(3, '0')}`,
        authorId: alice.publicKeyHex,
        title: `Stress ${prefix} ${i}`,
        tags: ['stress', `tag${i % 4}`],
        createdAt: 1_700_000_000_000 + i * 1000,
        postRevision: 1,
        scoreEstimate: trendingScoreMilli(i % 11, i % 4, i % 6, i + 1),
      }))
    const counts: Record<string, number> = {
      latest: 48,
      tag: 24,
      trending: 24,
      top: 16,
      search: 12,
    }
    const kinds = ['latest', 'tag', 'trending', 'top', 'search'] as const
    const publishTimes: number[] = []
    const publishes = kinds.map((kind, i) => {
      const params = paramsFor.discovery(kind, indexer.publicKeyHex, bucket, shard)
      const started = performance.now()
      return socialsA[i % 3]
        .publishDiscoveryIndex(indexer, params, { entries: makeEntries(kind, counts[kind]) })
        .then((r) => {
          publishTimes.push(performance.now() - started)
          return r
        })
    })
    assertSettledFulfilled(await Promise.allSettled(publishes), 'parallel discovery publishes')

    for (const kind of kinds) {
      const params = paramsFor.discovery(kind, indexer.publicKeyHex, bucket, shard)
      const state: any = await cliA2.readDiscoveryIndex(params)
      check(state?.entries?.length === counts[kind], `${kind} entries mismatch: ${state?.entries?.length}`)
      await measure(cliA3, params, 'discovery', `discovery ${kind}`)
    }
    const latestParams = paramsFor.discovery('latest', indexer.publicKeyHex, bucket, shard)
    await cliA.publishDiscoveryIndex(indexer, latestParams, {
      entries: [...makeEntries('latest', counts.latest), ...makeEntries('latest-extra', 1)],
      revision: 2,
    })
    const latest: any = await cliA3.readDiscoveryIndex(latestParams)
    check(latest?.revision === 2 && latest.entries.length === counts.latest + 1, 'latest discovery update failed')
    const latestBytes = await measure(cliA, latestParams, 'discovery', 'discovery latest rev2')

    // Find largest entry count under 95% of the 512 KiB cap, then publish it.
    const capParams = paramsFor.discovery('latest', indexer.publicKeyHex, 'cap-bucket', 'ff')
    const capEntry = (i: number) => ({
      postId: `cap-${String(i).padStart(3, '0')}`,
      authorId: alice.publicKeyHex,
      title: `Cap ${i} ` + 'x'.repeat(180),
      tags: Array.from({ length: 16 }, (_, j) => `t${String(j).padStart(2, '0')}`),
      thumbnail: {
        kind: 'media',
        v: 1,
        binding: 'b'.repeat(2100),
        descriptor: 'd'.repeat(1890),
      },
      createdAt: 1_700_000_000_000 + i,
      postRevision: 1,
      scoreEstimate: i,
    })
    const capEntries = (n: number) =>
      Array.from({ length: n }, (_, i) => capEntry(i))
    let nearCount = 120
    let nearState: any = null
    for (; nearCount >= 1; nearCount--) {
      try {
        const candidate = buildDiscoveryState(capParams, { entries: capEntries(nearCount) }, indexer)
        const bytes = canonicalBytes(candidate).length
        if (bytes <= Math.floor(CAPS.discovery * 0.95)) {
          nearState = candidate
          break
        }
      } catch (e) {
        if (!(e instanceof ProtocolError && e.code === 'TOO_LARGE')) throw e
      }
    }
    check(nearState, 'could not build a near-cap discovery state under 95% cap')
    const nearBytes = canonicalBytes(nearState).length
    check(nearBytes > CAPS.discovery * 0.75, `near-cap state only ${nearBytes} bytes`)
    const nearTimes: number[] = []
    const nearStart = performance.now()
    await cliA.putDocument(capParams, nearState)
    nearTimes.push(performance.now() - nearStart)
    const nearRead: any = await cliA2.readDiscoveryIndex(capParams)
    check(nearRead?.entries?.length === nearCount, `near-cap entries mismatch: ${nearRead?.entries?.length}`)
    const nearObserved = await measure(cliA3, capParams, 'discovery', `discovery near-cap ${nearCount} entries`)
    check(nearObserved === nearBytes, `near-cap state size changed: ${nearObserved} != ${nearBytes}`)

    // Over-cap manifest must fail locally with TOO_LARGE (contract cap mirror).
    let overCapError: any = null
    try {
      buildDiscoveryState(capParams, { entries: capEntries(nearCount + 80) }, indexer)
    } catch (e) {
      overCapError = e
    }
    check(
      overCapError instanceof ProtocolError && overCapError.code === 'TOO_LARGE',
      `over-cap discovery did not fail TOO_LARGE: ${overCapError}`,
    )
    const pct = ((nearBytes / CAPS.discovery) * 100).toFixed(1)
    return `5 indexes, publish[${stats(publishTimes)}] latest=${latestBytes}B, near-cap=${nearBytes}B/${CAPS.discovery}B (${pct}%, entries=${nearCount}) PUT ${nearTimes[0].toFixed(1)}ms, over-cap=TOO_LARGE`
  })

  await step('social graph: follow/unfollow, mute, block across relations', async () => {
    const edgeDefs = [
      { relation: 'follow' as const, targetType: 'user' as const, targetId: bob.publicKeyHex, active: true },
      { relation: 'follow' as const, targetType: 'tag' as const, targetId: 'nature', active: true },
      { relation: 'block' as const, targetType: 'user' as const, targetId: bob.publicKeyHex, active: true },
      { relation: 'mute' as const, targetType: 'tag' as const, targetId: 'politics', active: true },
    ]
    const settles = await Promise.allSettled(
      edgeDefs.map((def, i) => socialsA[i % 3].setSocialEdge(alice, def)),
    )
    assertSettledFulfilled(settles, 'concurrent social edge writes')
    for (const def of edgeDefs) {
      const edges: any[] = await cliA2.readSocialEdges(
        alice.publicKeyHex,
        def.targetType,
        def.targetId,
        def.relation,
      )
      check(edges.length === 1 && edges[0].active === true, `missing ${def.relation} edge`)
      const params = socialGraphParams(alice.publicKeyHex, def.targetType, def.targetId, def.relation)
      await measure(cliA3, params, 'social', `social ${def.relation}/${def.targetType}`)
    }
    const unfollow = await cliA.setSocialEdge(alice, {
      targetType: 'user',
      targetId: bob.publicKeyHex,
      active: false,
    })
    check(unfollow.revision === 2, `unfollow revision ${unfollow.revision}`)
    const followEdges: any[] = await cliA2.readSocialEdges(alice.publicKeyHex, 'user', bob.publicKeyHex)
    check(followEdges[0].active === false, 'unfollow did not stick')
    const blockEdges: any[] = await cliA3.readSocialEdges(
      alice.publicKeyHex,
      'user',
      bob.publicKeyHex,
      'block',
    )
    check(blockEdges[0].active === true, 'block edge affected by unfollow')
    return `edges=${edgeDefs.length}+unfollow`
  })

  await step('notifications: concurrent senders, same eventId collision retained', async () => {
    const seg = '2026-12/00001'
    await cliA.sendNotification(bob, seg, {
      eventId: 'notif-1',
      recipientId: alice.publicKeyHex,
      type: 'comment',
      targetId: 'stress-comment-post',
    })
    const settled = await Promise.allSettled([
      cliA2.sendNotification(mod, seg, {
        eventId: 'notif-1',
        recipientId: alice.publicKeyHex,
        type: 'follow',
        targetId: mod.publicKeyHex,
      }),
      cliA3.sendNotification(carol, seg, {
        eventId: 'notif-2',
        recipientId: alice.publicKeyHex,
        type: 'mention',
        targetId: 'stress-post-0',
      }),
    ])
    assertSettledFulfilled(settled, 'concurrent notifications')
    const notifications: any[] = await cliA.readNotifications(alice.publicKeyHex, seg)
    check(notifications.length === 3, `expected 3 notifications, got ${notifications.length}`)
    check(new Set(notifications.map((n) => n.senderId)).size === 3, 'notification senders collapsed')
    const bytes = await measure(
      cliA2,
      paramsFor.notification(alice.publicKeyHex, seg),
      'notification',
      'notification',
    )
    return `records=${notifications.length} bytes=${bytes}`
  })

  await step('private inbox: concurrent encrypted messages from 2 senders', async () => {
    const seg = '2026-12/00001'
    await cliA.sendPrivateMessage(eve, seg, {
      messageId: 'msg-seed',
      recipientId: alice.publicKeyHex,
      plaintext: 'seed message',
    })
    const settled = await Promise.allSettled([
      cliA2.sendPrivateMessage(bob, seg, {
        messageId: 'msg-1',
        recipientId: alice.publicKeyHex,
        plaintext: 'secret from bob',
      }),
      cliA3.sendPrivateMessage(carol, seg, {
        messageId: 'msg-1',
        recipientId: alice.publicKeyHex,
        plaintext: 'secret from carol',
      }),
    ])
    assertSettledFulfilled(settled, 'concurrent private messages')
    const inbox = await cliA2.readPrivateInbox(alice, alice.publicKeyHex, seg)
    check(inbox.length === 3, `expected 3 messages, got ${inbox.length}`)
    const plaintexts = inbox.map((m) => m.plaintext).sort()
    check(
      JSON.stringify(plaintexts) ===
        JSON.stringify(['secret from bob', 'secret from carol', 'seed message']),
      `private plaintext mismatch: ${JSON.stringify(plaintexts)}`,
    )
    let eveFailed = false
    try {
      decryptPrivateMessage(eve.secretKey, inbox[0].record as any)
    } catch (e) {
      eveFailed = e instanceof ProtocolError
    }
    check(eveFailed, 'third party could decrypt private message')
    const bytes = await measure(
      cliA3,
      paramsFor.private(alice.publicKeyHex, seg),
      'private',
      'private inbox',
    )
    return `messages=${inbox.length} bytes=${bytes}`
  })

  await step('moderation: concurrent label/report/filter + projections', async () => {
    await cliA.putModerationRecord(mod, mod.publicKeyHex, {
      recordId: 'label-1',
      kind: 'label',
      targetId: 'stress-post-0',
      label: 'hide',
    })
    const settled = await Promise.allSettled([
      cliA2.putModerationRecord(bob, mod.publicKeyHex, {
        recordId: 'report-1',
        kind: 'report',
        targetId: 'stress-post-0',
        label: 'spam',
        reason: 'stress report',
      }),
      cliA3.putModerationRecord(mod, mod.publicKeyHex, {
        recordId: 'filter-1',
        kind: 'filter',
        targetId: 'tag-spam',
        action: 'hide',
        reason: 'stress filter',
      }),
    ])
    assertSettledFulfilled(settled, 'concurrent moderation records')
    const records = await cliA2.readModeration(mod.publicKeyHex)
    check(records.length === 3, `expected 3 moderation records, got ${records.length}`)
    const summary = summarizeModeration(records)
    check(isTargetHidden(summary, 'stress-post-0'), 'moderated post should be hidden')
    check(isTargetHidden(summary, 'tag-spam'), 'filtered tag should be hidden')
    check(summary.reports.length === 1 && summary.filters.length === 1, 'moderation summary mismatch')
    const bytes = await measure(cliA, paramsFor.moderation(mod.publicKeyHex), 'moderation', 'moderation')
    return `records=${records.length} bytes=${bytes}`
  })

  await step('collections: public entries + private encrypted list', async () => {
    const pubParams = paramsFor.collection(alice.publicKeyHex, 'stress-public')
    await cliA.publishCollection(alice, 'stress-public', {
      name: 'Favorites',
      description: 'stress saved posts',
      visibility: 'public',
      entries: [
        { postId: 'stress-post-2', addedAt: 2, position: 'b' },
        { postId: 'stress-post-0', addedAt: 1, position: 'a' },
        { postId: 'stress-post-1', addedAt: 3, position: 'a' },
      ],
    })
    const pub: any = await cliA2.readCollection(alice.publicKeyHex, 'stress-public')
    check(
      JSON.stringify(pub.entries.map((e: any) => e.postId)) ===
        JSON.stringify(['stress-post-0', 'stress-post-1', 'stress-post-2']),
      'public collection entry order mismatch',
    )
    await measure(cliA3, pubParams, 'collection', 'collection public')

    const privId = 'stress-private'
    const privParams = paramsFor.collection(alice.publicKeyHex, privId)
    await cliA.publishCollection(alice, privId, {
      name: 'Secret folder',
      description: 'private entries',
      visibility: 'private',
      entries: [{ type: 'block', userId: bob.publicKeyHex, addedAt: 10 }],
    })
    const priv: any = await cliA2.readCollection(alice.publicKeyHex, privId)
    check(priv.visibility === 'private' && priv.name === '' && priv.entries.length === 0, 'private collection plaintext leaked')
    check(priv.encrypted?.alg === 'aes-256-gcm', 'private collection missing encryption')
    const opened = openPrivateCollection(
      alice.secretKey,
      alice.publicKeyHex,
      privId,
      priv.encrypted,
    )
    check(opened.name === 'Secret folder', 'private collection decrypt name mismatch')
    check(opened.entries[0].userId === bob.publicKeyHex, 'private collection decrypt entries mismatch')
    let wrongContextFailed = false
    try {
      openPrivateCollection(alice.secretKey, alice.publicKeyHex, 'other-collection', priv.encrypted)
    } catch (e) {
      wrongContextFailed = e instanceof ProtocolError
    }
    check(wrongContextFailed, 'private collection wrong context decrypted')
    const privBytes = await measure(cliA3, privParams, 'collection', 'collection private')
    return `publicEntries=3 privateBytes=${privBytes}`
  })

  await step('release registry: publish + revision + migration resolution', async () => {
    const protocol = 'fimgur-social-object'
    await cliA.publishRelease(mod, protocol, {
      currentVersion: 2,
      wasmHash: SOCIAL_WASM_CODE_HASH_HEX,
      migrations: [{ from: 1, to: 2, wasmHash: SOCIAL_WASM_CODE_HASH_HEX }],
    })
    await cliA2.publishRelease(mod, protocol, {
      currentVersion: 3,
      wasmHash: SOCIAL_WASM_CODE_HASH_HEX,
      migrations: [
        { from: 1, to: 2, wasmHash: SOCIAL_WASM_CODE_HASH_HEX },
        { from: 2, to: 3, wasmHash: SOCIAL_WASM_CODE_HASH_HEX },
      ],
      revision: 2,
    })
    const release: any = await cliA3.readRelease(protocol, mod.publicKeyHex)
    check(release?.revision === 2 && release.currentVersion === 3, 'release revision update failed')
    check(
      JSON.stringify(resolveReleaseTarget(release, 1)) ===
        JSON.stringify({ version: 3, wasmHash: SOCIAL_WASM_CODE_HASH_HEX }),
      'release migration chain from v1 failed',
    )
    check(
      JSON.stringify(resolveReleaseTarget(release, 2)) ===
        JSON.stringify({ version: 3, wasmHash: SOCIAL_WASM_CODE_HASH_HEX }),
      'release migration chain from v2 failed',
    )
    const bytes = await measure(
      cliA,
      paramsFor.release(protocol, mod.publicKeyHex),
      'release',
      'release',
    )
    return `rev=${release.revision} v=${release.currentVersion} bytes=${bytes}`
  })

  await step('peer isolation: peer B independent publish, cross-peer invisible, offline rejects', async () => {
    await socialsB[0].publishIdentity(bob, {
      username: 'bob-b',
      displayName: 'Bob on B',
      bio: 'peer B local only',
    })
    const postB = await socialsB[0].publishPost(
      bob,
      { title: 'Peer B post', items: [{ id: 'img', reference: ref('peer-b'), width: 640, height: 480 }] },
      { postId: 'peer-b-post' },
    )
    const idB: any = await socialsB[0].readIdentity(bob.publicKeyHex)
    const postReadB: any = await socialsB[0].readPost(bob.publicKeyHex, postB.postId)
    check(idB?.username === 'bob-b', 'peer B identity read failed')
    check(postReadB?.title === 'Peer B post', 'peer B post read failed')

    const bobOnA = await socialsA[0].readIdentity(bob.publicKeyHex)
    const aliceOnB = await socialsB[0].readIdentity(alice.publicKeyHex)
    check(bobOnA === null, 'peer B identity visible on isolated peer A')
    check(aliceOnB === null, 'peer A identity visible on isolated peer B')

    await stopNode(nodeB)
    const outcome = await withDeadline(socialsB[0].readIdentity(bob.publicKeyHex), 6000)
    check(!outcome.deadline, 'offline peer B read hung past 6s')
    check(outcome.result.status === 'rejected', 'offline peer B read unexpectedly succeeded')
    const msg = String((outcome.result as PromiseRejectedResult).reason?.message || (outcome.result as PromiseRejectedResult).reason)
    return `B published/read locally; cross-peer reads null; after kill read rejected: ${msg}`
  })
} catch (e) {
  fatal = e
  console.error('FATAL outside steps:', e)
} finally {
  await cleanup()
  clearTimeout(guard)
}

// Summary
console.log('\n=== OPERATION RESULTS ===')
for (const r of results) {
  console.log(
    `${r.ok ? 'PASS' : 'FAIL'}  ${String(r.ms).padStart(5)}ms  ${r.name}${r.detail ? ' — ' + r.detail : ''}`,
  )
  if (!r.ok && r.error) console.log(r.error)
}
const failed = results.filter((r) => !r.ok)
if (fatal) console.log(`FATAL: ${String((fatal as any)?.stack || fatal)}`)

console.log('\n=== STATE BYTES VS CAPS ===')
for (const kind of Object.keys(CAPS) as (keyof typeof CAPS)[]) {
  const obs = sizeObs.get(kind)
  const cap = CAPS[kind]
  if (!obs) {
    console.log(`${kind.padEnd(13)} not measured (cap ${cap})`)
    continue
  }
  const pct = ((obs.bytes / cap) * 100).toFixed(1)
  console.log(
    `${kind.padEnd(13)} ${String(obs.bytes).padStart(8)} B / ${String(cap).padStart(7)} B  ${pct.padStart(5)}%  (${obs.label})`,
  )
}

console.log('\n=== WIRE REQUESTS ===')
for (const name of ['A', 'B'] as const) {
  const c = wire[name]
  const total = c.get + c.put + c.update
  console.log(
    `peer ${name}: get=${c.get} put=${c.put} update=${c.update} total=${total} missing=${c.misses} otherErrors=${c.errors} sumLatency=${c.ms.toFixed(1)}ms avg=${(c.ms / Math.max(1, total)).toFixed(1)}ms`,
  )
}
const totalMs = results.reduce((a, r) => a + r.ms, 0)
console.log(`\nsteps=${results.length} passed=${results.length - failed.length} failed=${failed.length} stepTimeSum=${totalMs}ms`)

const allOk = !fatal && failed.length === 0 && results.length > 0
await new Promise<void>((resolve) => {
  process.stdout.write(`\n${allOk ? 'SOCIAL STRESS TEST PASS' : 'SOCIAL STRESS TEST FAIL'}\n`, () =>
    resolve(),
  )
})
// Some FreenetWsApi request timers from intentionally timed-out/closed sockets
// can stay pending; cleanup has already killed peers, so exit explicitly.
process.exit(allOk ? 0 : 1)
