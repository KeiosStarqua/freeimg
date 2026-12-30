import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FreeimgSocial,
  MemoryPrekeyStore,
  MemorySocialTransport,
  PREKEY_BUNDLE_MESSAGE_ID,
  PREKEY_BUNDLE_SEGMENT,
  PRIVATE_MESSAGE_V2_MAGIC,
  ProtocolError,
  buildPrekeyBundleRecord,
  decryptPrivateMessage,
  decryptPrivateMessageWithStore,
  encryptPrivateMessage,
  encryptPrivateMessageV2,
  generatePrekeyPair,
  isPrivateMessageV2,
  keyPairFromSeed,
  paramsFor,
  prekeyStoreKey,
  sha256Bytes,
  signPrekeyBundle,
  validatePrekeyBundle,
} from '../../packages/protocol/src/index.ts'

const seed = (label: string) => sha256Bytes(new TextEncoder().encode(label))
const keys = (label: string) => keyPairFromSeed(seed(label))

function envelopeOf(ciphertext: string): any {
  const raw = Buffer.from(ciphertext, 'base64url').toString('utf8')
  assert.equal(raw.startsWith(PRIVATE_MESSAGE_V2_MAGIC), true)
  return JSON.parse(raw.slice(PRIVATE_MESSAGE_V2_MAGIC.length))
}

test('prekey bundles are signed, reusable, versioned and recover from lost local keys', async () => {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const bob = keys('fs-bundle-bob')
  const store = new MemoryPrekeyStore()

  assert.equal(await social.readPrekeyBundle(bob.publicKeyHex), null)
  const first = await social.ensurePrekeyBundle(bob, store)
  assert.equal(first.published, true)
  assert.equal(first.bundle.v, 1)
  assert.equal(first.bundle.identity, bob.publicKeyHex)
  assert.equal(first.bundle.revision, 1)
  assert.equal(first.bundle.otks.length, 10)
  assert.equal(first.record.messageId, PREKEY_BUNDLE_MESSAGE_ID)
  assert.equal(first.record.senderId, bob.publicKeyHex)
  assert.equal(first.record.recipientId, bob.publicKeyHex)

  const remote = await social.readPrekeyBundle(bob.publicKeyHex)
  assert.deepEqual(remote, first.bundle)
  // Record lives in the recipient's own prekeys/1 private inbox segment.
  const state = await social.read(paramsFor.private(bob.publicKeyHex, PREKEY_BUNDLE_SEGMENT))
  assert.equal((state!.records as any[]).length, 1)

  const again = await social.ensurePrekeyBundle(bob, store)
  assert.equal(again.published, false)
  assert.deepEqual(again.bundle, first.bundle)

  const forced = await social.ensurePrekeyBundle(bob, store, { force: true, bundleSize: 4 })
  assert.equal(forced.published, true)
  assert.equal(forced.bundle.revision, 2)
  assert.equal(forced.bundle.otks.length, 4)
  assert.notEqual(forced.bundle.spk.id, first.bundle.spk.id)

  // Local store lost all keys: publish a fresh bundle replacing the old one.
  const freshStore = new MemoryPrekeyStore()
  const rebuilt = await social.ensurePrekeyBundle(bob, freshStore)
  assert.equal(rebuilt.published, true)
  assert.equal(rebuilt.bundle.revision, 3)
  assert.notEqual(rebuilt.bundle.spk.id, forced.bundle.spk.id)
  assert.deepEqual(await social.readPrekeyBundle(bob.publicKeyHex), rebuilt.bundle)
  // JSON snapshot round-trip keeps private material.
  const restored = new MemoryPrekeyStore(freshStore.snapshot())
  assert.deepEqual(restored.get(prekeyStoreKey(rebuilt.bundle.spk.id, 'spk')), freshStore.get(prekeyStoreKey(rebuilt.bundle.spk.id, 'spk')))
})

test('forward-secret v2 messages decrypt once, consume the one-time prekey and rotate bundle', async () => {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const alice = keys('fs-alice')
  const bob = keys('fs-bob')
  const storeB = new MemoryPrekeyStore()

  const published = await social.ensurePrekeyBundle(bob, storeB)
  const bundle = await social.readPrekeyBundle(bob.publicKeyHex)
  assert.deepEqual(bundle, published.bundle)

  const sent1 = await social.sendForwardSecretPrivateMessage(alice, '00001', {
    messageId: 'm1',
    recipientId: bob.publicKeyHex,
    plaintext: 'hello forward secret',
  })
  const rec1 = sent1.record!
  assert.equal(isPrivateMessageV2(rec1.ciphertext as string), true)
  const env1 = envelopeOf(rec1.ciphertext as string)
  assert.equal(env1.v, 2)
  assert.equal(env1.spkId, bundle!.spk.id)
  assert.ok(bundle!.otks.some((o) => o.id === env1.otkId))

  // Legacy static ciphertext differs and remains readable via legacy path.
  const legacyCt = encryptPrivateMessage(
    alice.secretKey,
    alice.publicKeyHex,
    bob.publicKeyHex,
    'm1',
    'hello forward secret',
  )
  assert.notEqual(legacyCt, rec1.ciphertext)

  const inbox1 = await social.readPrivateInbox(bob, bob.publicKeyHex, '00001', { prekeyStore: storeB })
  assert.equal(inbox1.length, 1)
  assert.equal(inbox1[0].plaintext, 'hello forward secret')
  // Used OTK private is deleted; SPK remains for remaining messages.
  assert.equal(storeB.get(prekeyStoreKey(env1.otkId, 'otk')), undefined)
  assert.ok(storeB.get(prekeyStoreKey(bundle!.spk.id, 'spk')))

  // readPrivateInbox republished a topped-up bundle without the consumed OTK.
  const rotated = await social.readPrekeyBundle(bob.publicKeyHex)
  assert.equal(rotated!.revision, 2)
  assert.equal(rotated!.spk.id, bundle!.spk.id)
  assert.equal(rotated!.otks.length, 10)
  assert.equal(rotated!.otks.some((o) => o.id === env1.otkId), false)
  for (const kept of bundle!.otks.filter((o) => o.id !== env1.otkId)) {
    assert.equal(rotated!.otks.some((o) => o.id === kept.id), true)
  }

  // Replaying the old record with current or empty local store fails: identity
  // secret alone (plus current prekeys) cannot recover messages after OTK use.
  const rec1Input = rec1 as any
  assert.throws(() => decryptPrivateMessage(bob.secretKey, rec1Input), ProtocolError)
  assert.throws(() => decryptPrivateMessage(bob.secretKey, rec1Input, storeB), ProtocolError)
  assert.throws(
    () => decryptPrivateMessageWithStore(bob.secretKey, rec1Input, new MemoryPrekeyStore()),
    ProtocolError,
  )
  const replayInbox = await social.readPrivateInbox(bob, bob.publicKeyHex, '00001', { prekeyStore: storeB })
  assert.equal(replayInbox.length, 0)

  // Next message picks a fresh remaining OTK from the rotated bundle and uses a
  // fresh ephemeral key/nonce, so ciphertext differs even with same plaintext.
  const sent2 = await social.sendForwardSecretPrivateMessage(alice, '00002', {
    messageId: 'm2',
    recipientId: bob.publicKeyHex,
    plaintext: 'hello forward secret',
  })
  const rec2 = sent2.record!
  assert.equal(isPrivateMessageV2(rec2.ciphertext as string), true)
  assert.notEqual(rec2.ciphertext, rec1.ciphertext)
  const env2 = envelopeOf(rec2.ciphertext as string)
  assert.equal(rotated!.otks.some((o) => o.id === env2.otkId), true)
  const inbox2 = await social.readPrivateInbox(bob, bob.publicKeyHex, '00002', { prekeyStore: storeB })
  assert.equal(inbox2.length, 1)
  assert.equal(inbox2[0].plaintext, 'hello forward secret')
  assert.equal(storeB.get(prekeyStoreKey(env2.otkId, 'otk')), undefined)

  // Tampering with routing metadata bound by AAD fails authentication.
  const freshBobStore = new MemoryPrekeyStore()
  const fresh = await social.ensurePrekeyBundle(bob, freshBobStore, { force: true })
  const recTampered = {
    senderId: alice.publicKeyHex,
    recipientId: bob.publicKeyHex,
    messageId: 'm3',
    ciphertext: encryptPrivateMessageV2(
      alice.secretKey,
      alice.publicKeyHex,
      bob.publicKeyHex,
      'm3',
      'aad bound',
      fresh.bundle,
    ),
  }
  assert.equal(decryptPrivateMessage(bob.secretKey, recTampered, freshBobStore), 'aad bound')
  // Rebuild fresh for tamper check since the OTK was consumed above.
  const fresh2 = await social.ensurePrekeyBundle(bob, freshBobStore, { force: true })
  const ct3 = encryptPrivateMessageV2(
    alice.secretKey,
    alice.publicKeyHex,
    bob.publicKeyHex,
    'm3',
    'aad bound',
    fresh2.bundle,
  )
  assert.throws(
    () =>
      decryptPrivateMessage(
        bob.secretKey,
        { senderId: alice.publicKeyHex, recipientId: bob.publicKeyHex, messageId: 'm4', ciphertext: ct3 },
        freshBobStore,
      ),
    ProtocolError,
  )
  assert.equal(
    decryptPrivateMessage(
      bob.secretKey,
      { senderId: alice.publicKeyHex, recipientId: bob.publicKeyHex, messageId: 'm3', ciphertext: ct3 },
      freshBobStore,
    ),
    'aad bound',
  )
})

test('bundle with no OTK still works via SPK and does not consume store entries', () => {
  const alice = keys('fs-no-otk-alice')
  const bob = keys('fs-no-otk-bob')
  const store = new MemoryPrekeyStore()
  const spk = generatePrekeyPair(store, 'spk')
  const bundle = signPrekeyBundle(bob, { spk, otks: [], createdAt: 1, revision: 1 })
  assert.equal(bundle.otks.length, 0)
  const ciphertext = encryptPrivateMessageV2(
    alice.secretKey,
    alice.publicKeyHex,
    bob.publicKeyHex,
    'no-otk',
    'spk only',
    bundle,
  )
  const env = envelopeOf(ciphertext)
  assert.equal(env.otkId, undefined)
  const record = {
    senderId: alice.publicKeyHex,
    recipientId: bob.publicKeyHex,
    messageId: 'no-otk',
    ciphertext,
  }
  assert.equal(decryptPrivateMessageWithStore(bob.secretKey, record, store), 'spk only')
  assert.ok(store.get(prekeyStoreKey(spk.id, 'spk')))
})

test('tampered prekey bundles and wrong-owner bundles are rejected', async () => {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const alice = keys('fs-tamper-alice')
  const bob = keys('fs-tamper-bob')
  const store = new MemoryPrekeyStore()
  const { bundle } = await social.ensurePrekeyBundle(bob, store)

  assert.throws(() => validatePrekeyBundle({ ...bundle, signature: '0'.repeat(128) }), ProtocolError)
  assert.throws(() => validatePrekeyBundle({ ...bundle, otks: bundle.otks.slice(1) }), ProtocolError)
  assert.throws(
    () => validatePrekeyBundle({ ...bundle, extra: true }),
    ProtocolError,
  )
  assert.throws(
    () =>
      encryptPrivateMessageV2(
        alice.secretKey,
        alice.publicKeyHex,
        bob.publicKeyHex,
        'm',
        'x',
        { ...bundle, otks: bundle.otks.slice(1) },
      ),
    ProtocolError,
  )
  // Validly signed bundle for Alice cannot be used to encrypt to Bob.
  const aliceBundle = signPrekeyBundle(alice, {
    spk: bundle.spk,
    otks: bundle.otks,
    createdAt: 1,
    revision: 1,
  })
  assert.throws(
    () =>
      encryptPrivateMessageV2(alice.secretKey, alice.publicKeyHex, bob.publicKeyHex, 'm', 'x', aliceBundle),
    ProtocolError,
  )
  // Bundle record can only be published in the owner's own inbox.
  assert.throws(
    () =>
      buildPrekeyBundleRecord(
        paramsFor.private(bob.publicKeyHex, PREKEY_BUNDLE_SEGMENT),
        aliceBundle,
        alice,
      ),
    ProtocolError,
  )
})

test('missing prekey bundle falls back to legacy v1 messages', async () => {
  const transport = new MemorySocialTransport()
  const social = new FreeimgSocial(transport)
  const alice = keys('fs-fallback-alice')
  const carol = keys('fs-fallback-carol')
  assert.equal(await social.readPrekeyBundle(carol.publicKeyHex), null)

  const sent = await social.sendForwardSecretPrivateMessage(alice, '00001', {
    messageId: 'legacy-1',
    recipientId: carol.publicKeyHex,
    plaintext: 'no bundle yet',
  })
  assert.equal(isPrivateMessageV2(sent.record!.ciphertext as string), false)
  const inbox = await social.readPrivateInbox(carol, carol.publicKeyHex, '00001')
  assert.equal(inbox.length, 1)
  assert.equal(inbox[0].plaintext, 'no bundle yet')
  // Sender still decrypts legacy own sent messages as before.
  const sentView = await social.readPrivateInbox(alice, carol.publicKeyHex, '00001')
  assert.equal(sentView[0].plaintext, 'no bundle yet')

  // Published prekeys in the same inbox are never surfaced as chat messages.
  const storeC = new MemoryPrekeyStore()
  await social.ensurePrekeyBundle(carol, storeC)
  const inboxWithBundle = await social.readPrivateInbox(carol, carol.publicKeyHex, '00001')
  assert.equal(inboxWithBundle.length, 1)
  assert.equal(inboxWithBundle[0].plaintext, 'no bundle yet')
  const prekeyInbox = await social.readPrivateInbox(carol, carol.publicKeyHex, PREKEY_BUNDLE_SEGMENT)
  assert.equal(prekeyInbox.length, 0)
})
