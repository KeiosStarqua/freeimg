import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { hkdfSync, createCipheriv } from 'node:crypto'
import { blake3 } from '@noble/hashes/blake3.js'
import { bytesToHex } from '@noble/hashes/utils.js'
import {
  encode,
  decode,
  decodeCanonical,
} from '../../packages/media/src/cbor.ts'
import {
  WASM_CODE_HASH,
  WASM_CODE_HASH_HEX,
  KINDS,
  makeObject,
  encodeParams,
  decodeParams,
  verifyObjectState,
  deriveObjectKey,
  validateDescriptor,
  encodeDescriptor,
  decodeDescriptor,
  b64uEncode,
  b64uDecode,
  chooseShardCapacity,
} from '../../packages/media/src/protocol.ts'
import {
  deriveKey,
  deriveKeys,
  INFO,
  seal,
  open,
  aadFor,
  nonceFor,
  encryptObject,
  decryptObject,
  sha256,
} from '../../packages/media/src/crypto.ts'
import {
  generatorMatrix,
  encodeParity,
  reconstruct,
  erasureEncode,
  gfMul,
  gfInv,
} from '../../packages/media/src/rs.ts'
import { encodeReference as encRef, decodeReference, checkDescriptorContext } from '../../packages/media/src/reference.ts'

test('T03: CBOR strict deterministic vectors and rejection', () => {
  assert.deepEqual([...encode(0)], [0x00])
  assert.deepEqual([...encode(23)], [0x17])
  assert.deepEqual([...encode(24)], [0x18, 0x18])
  assert.deepEqual([...encode(1000)], [0x19, 0x03, 0xe8])
  assert.deepEqual([...encode({ b: 1, a: 2 })], [0xa2, 0x61, 0x61, 0x02, 0x61, 0x62, 0x01])
  assert.deepEqual([...encode({ aa: 1, b: 2 })], [0xa2, 0x61, 0x62, 0x02, 0x62, 0x61, 0x61, 0x01])
  assert.deepEqual([...encode(new Uint8Array([1, 2]))], [0x42, 1, 2])
  assert.deepEqual([...encode('a')], [0x61, 0x61])
  assert.deepEqual([...encode([true, false, null])], [0x83, 0xf5, 0xf4, 0xf6])
  const value = { z: [1, new Uint8Array([3]), 'ok'], a: { b: true } }
  const bytes = encode(value)
  const round = decodeCanonical(bytes)
  assert.equal(round.a.b, true)
  assert.equal(round.z[2], 'ok')
  assert.deepEqual([...round.z[1]], [3])
  const bad = [
    [0x18, 0x01], // non-canonical integer
    [0x01, 0x00], // trailing
    [0x9f, 0xff], // indefinite array
    [0x20], // negative
    [0xf9, 0, 0], // float
    [0xc0, 0x00], // tag
    [0xa2, 0x61, 0x62, 0x01, 0x61, 0x61, 0x02], // wrong key order
    [0xa2, 0x61, 0x61, 0x01, 0x61, 0x61, 0x02], // duplicate key
    [0x82, 0x01], // truncated array
    [0x5f, 0x41, 0x00, 0xff], // indefinite bytes
    [0x1b, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff], // unsafe uint
  ]
  for (const b of bad) assert.throws(() => decodeCanonical(Uint8Array.from(b)), undefined, 'should reject ' + bytesToHex(Uint8Array.from(b)))
})

test('T03: base64url is strict and unpadded', () => {
  for (const bytes of [new Uint8Array([]), Uint8Array.of(0), Uint8Array.of(1, 2), Uint8Array.of(250, 251, 252, 253, 254)])
    assert.deepEqual(b64uDecode(b64uEncode(bytes)), bytes)
  assert.throws(() => b64uDecode('AQ=='))
  assert.throws(() => b64uDecode('A'))
})

test('T01/T02: object params, derived key and verification', () => {
  const state = new TextEncoder().encode('synthetic blob')
  const { ref, params } = makeObject(KINDS.shard, state)
  assert.equal(params.length, 42)
  assert.equal(new TextDecoder().decode(params.subarray(0, 4)), 'FMOB')
  assert.equal(params[4], 1)
  assert.equal(params[5], 1)
  assert.equal(ref.key.length, 32)
  assert.equal(deriveObjectKey(params).length, 32)
  assert.deepEqual(verifyObjectState(ref, state), params)
  const p = decodeParams(params)
  assert.equal(p.kind, KINDS.shard)
  assert.equal(p.len, state.length)
  // same bytes -> same ref/key
  assert.deepEqual(makeObject(KINDS.shard, state).ref, ref)
  // tampered state / wrong code / malformed params
  const tampered = Uint8Array.from(state)
  tampered[0] ^= 1
  assert.throws(() => verifyObjectState(ref, tampered), /hash|length/i)
  assert.throws(() => verifyObjectState({ ...ref, code: new Uint8Array(32) }, state), /code/i)
  assert.throws(() => verifyObjectState({ ...ref, key: new Uint8Array(32) }, state), /key/i)
  assert.throws(() => decodeParams(Uint8Array.of(0)), /Invalid object parameters/)
  assert.throws(() => encodeParams(9, state), /kind/i)
  assert.throws(() => encodeParams(KINDS.thumbnail, new Uint8Array(32 * 1024 + 17)), /limit/i)
})

test('T24: committed media wasm artifact hash matches allowlist', () => {
  const wasm = readFileSync(fileURLToPath(new URL('../../packages/contract-artifacts/dist/freeimg-media-object.wasm', import.meta.url)))
  assert.equal(bytesToHex(blake3(wasm)), WASM_CODE_HASH_HEX)
  assert.equal(bytesToHex(WASM_CODE_HASH), WASM_CODE_HASH_HEX)
  assert.ok(wasm.length > 0)
})

test('T03: HKDF key separation matches Node crypto HKDF and distinct domains', () => {
  const dek = new Uint8Array(32).fill(7)
  const mediaId = new Uint8Array(32).fill(9)
  for (const [name, info] of [['manifest', INFO.manifest], ['data', INFO.data], ['thumbnail', INFO.thumbnail]]) {
    const expected = new Uint8Array(hkdfSync('sha256', dek, mediaId, info, 32))
    assert.deepEqual(deriveKey(dek, mediaId, info), expected, name)
  }
  const keys = deriveKeys(dek, mediaId)
  assert.notDeepEqual(keys.manifest, keys.data)
  assert.notDeepEqual(keys.data, keys.thumbnail)
  assert.notDeepEqual(keys.manifest, keys.thumbnail)
})

test('T03: AES-256-GCM NIST vector, AAD and nonce rules', () => {
  const key = new Uint8Array(32)
  const nonce = new Uint8Array(12)
  const pt = new Uint8Array(16)
  const out = seal(key, nonce, new Uint8Array(), pt)
  assert.equal(bytesToHex(out), 'cea7403d4d606b6e074ec5d3baf39d18d0d1c8a799996bf0265b98b5d48ab919')
  assert.deepEqual(open(key, nonce, new Uint8Array(), out), pt)
  const bad = Uint8Array.from(out)
  bad[0] ^= 1
  assert.throws(() => open(key, nonce, new Uint8Array(), bad), /decryption/i)
  assert.throws(() => open(key, nonce, Uint8Array.of(1), out), /decryption/i)
  assert.deepEqual([...nonceFor(1)], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1])
  assert.deepEqual([...nonceFor(0x0000000102030405)], [0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5])
  assert.throws(() => nonceFor(0x0102030405060708))
  assert.throws(() => nonceFor(-1))
  const ctx = { mediaId: new Uint8Array(32), bindingId: new Uint8Array(32), conversationId: new Uint8Array([1]), authorId: new Uint8Array([2]), epoch: 1 }
  const aad = aadFor(ctx, 'data', 0, 5)
  assert.ok(aad.length > 20)
  assert.notDeepEqual(aad, aadFor(ctx, 'thumbnail', 0, 5))
  assert.notDeepEqual(aad, aadFor(ctx, 'data', 1, 5))
})

test('T03: RS systematic profiles, golden parity and recovery from any k shards', () => {
  const g = generatorMatrix(8, 2)
  assert.equal(g.length, 10)
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) assert.equal(g[i][j], i === j ? 1 : 0)
  }
  // GF(256) field sanity with 0x11d: 2 * 0x80 = 0x1b? 0x80<<1 = 0x100 ^ 0x11d = 0x1d
  assert.equal(gfMul(0x80, 2), 0x1d)
  assert.equal(gfMul(0x53, gfInv(0x53)), 1)
  // Golden vector for k=2,m=2 over 1..4 (frozen fixture).
  const data = [Uint8Array.of(1, 2, 3, 4), Uint8Array.of(5, 6, 7, 8)]
  const parity = encodeParity(data, 2)
  assert.equal(bytesToHex(parity[0]), '090a0b1c')
  assert.equal(bytesToHex(parity[1]), '0d0e0f10')
  const k = 8
  const m = 2
  const shards = Array.from({ length: k }, (_, i) => Uint8Array.from({ length: 64 }, (_, j) => (i * 37 + j * 11 + 3) & 0xff))
  const all = erasureEncode(shards, m)
  assert.equal(all.length, 10)
  for (let dropA = 0; dropA < 10; dropA++) {
    for (let dropB = dropA + 1; dropB < 10; dropB++) {
      const present = new Map()
      for (let i = 0; i < 10; i++) if (i !== dropA && i !== dropB) present.set(i, all[i])
      const rec = reconstruct(k, m, present)
      for (let i = 0; i < 10; i++) assert.deepEqual(rec.get(i), all[i], `drop ${dropA},${dropB} index ${i}`)
    }
  }
  // 3 missing in 8+2 cannot reconstruct
  const present = new Map()
  for (let i = 0; i < 7; i++) present.set(i, all[i])
  assert.throws(() => reconstruct(k, m, present), /Not enough valid shards/)
  // k=1,m=1 parity equals data
  const p1 = encodeParity([Uint8Array.of(9, 8, 7)], 1)
  assert.deepEqual(p1[0], Uint8Array.of(9, 8, 7))
})

test('T03/T09: descriptor codec, context binding and River reference budget', () => {
  const state = new TextEncoder().encode('manifest-bytes')
  const manifest = makeObject(KINDS.manifest, state).ref
  const base = {
    v: 1,
    mode: 'public',
    mediaId: new Uint8Array(32).fill(1),
    bindingId: new Uint8Array(32).fill(2),
    conversationId: new TextEncoder().encode('room-1/general'),
    authorId: new TextEncoder().encode('author-key'),
    epoch: 0,
    manifest,
    profile: 'fm-public-v1',
  }
  const desc = validateDescriptor(base)
  const enc = encodeDescriptor(desc)
  assert.deepEqual(decodeDescriptor(enc), desc)
  assert.throws(() => validateDescriptor({ ...base, mode: 'private', profile: 'fm-aesgcm-v1', dek: undefined }), /key/i)
  assert.throws(() => validateDescriptor({ ...base, dek: new Uint8Array(32) }), /key/i)
  const priv = validateDescriptor({ ...base, mode: 'private', profile: 'fm-aesgcm-v1', dek: new Uint8Array(32).fill(3) })
  assert.deepEqual(decodeDescriptor(encodeDescriptor(priv)), priv)
  const ref = encRef(desc)
  assert.ok(new TextEncoder().encode(JSON.stringify(ref)).length < 4096)
  assert.deepEqual(decodeReference(ref), desc)
  assert.throws(() => decodeReference({ ...ref, binding: b64uEncode(new Uint8Array(32)) }), /binding/i)
  assert.throws(() => decodeReference({ ...ref, extra: 1 }), /fields/i)
  assert.throws(() => checkDescriptorContext(desc, { conversationId: 'other', authorId: 'author-key', epoch: 0 }), /conversation/i)
  assert.throws(() => checkDescriptorContext(desc, { conversationId: 'room-1/general', authorId: 'other', epoch: 0 }), /author/i)
  assert.throws(() => checkDescriptorContext(desc, { conversationId: 'room-1/general', authorId: 'author-key', epoch: 1 }), /epoch/i)
  assert.equal(checkDescriptorContext(desc, { conversationId: 'room-1/general', authorId: 'author-key', epoch: 0 }), true)
  // shard capacity selection: smallest giving <= 8 data shards
  assert.equal(chooseShardCapacity(1), 32 * 1024)
  assert.equal(chooseShardCapacity(32 * 1024 * 8), 32 * 1024)
  assert.equal(chooseShardCapacity(32 * 1024 * 8 + 1), 128 * 1024)
  assert.equal(chooseShardCapacity(128 * 1024 * 8 + 1), 512 * 1024)
  assert.equal(chooseShardCapacity(100 * 1024 * 1024), 512 * 1024)
})
