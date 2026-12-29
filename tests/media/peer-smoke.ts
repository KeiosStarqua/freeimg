// Real-node smoke test for FreeMedia immutable binary contracts.
// Spawns an isolated local Freenet peer, PUTs and GETs objects through the
// committed contract WASM, and verifies exact bytes and tamper rejection.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { peer } from '../../tools/lab/peer.ts'
import { openFreenetWs } from '../../packages/media/src/freenet.ts'
import {
  FreeMedia,
  FreenetMediaTransport,
  WASM_CODE_HASH,
  WASM_CODE_HASH_HEX,
  encodeParams,
  makeObject,
  verifyObjectState,
  bytesToHex,
  MediaError,
} from '../../packages/media/src/index.ts'

const port = Number(process.env.TEST_MEDIA_PEER_PORT || 18990)
const dir = mkdtempSync(join(tmpdir(), 'fimgur-media-peer-'))
const wasm = new Uint8Array(readFileSync(fileURLToPath(new URL('../../packages/contract-artifacts/dist/fimgur-media-object.wasm', import.meta.url))))
let node
try {
  node = await peer(dir, port)

  const transportA = new FreenetMediaTransport({
    wasm,
    wasmHash: WASM_CODE_HASH,
    connect: () => openFreenetWs('ws://127.0.0.1:' + port + '/v1/contract/command'),
    timeoutMs: 45_000,
  })
  const transportB = new FreenetMediaTransport({
    wasm,
    wasmHash: WASM_CODE_HASH,
    connect: () => openFreenetWs('ws://127.0.0.1:' + port + '/v1/contract/command'),
    timeoutMs: 45_000,
  })
  // Put one small immutable object directly on A.
  const state = new TextEncoder().encode('free-media real peer object v1')
  const obj = makeObject(1, state)
  const put = await transportA.putImmutable(obj.ref, obj.params, obj.state)
  if (put.key !== (await import('../../packages/media/src/protocol.ts')).b64uEncode(obj.ref.key))
    throw Error('unexpected key')
  // Read back from B's own connection.
  const got = await transportB.get(obj.ref)
  if (bytesToHex(got.state) !== bytesToHex(state)) throw Error('bytes mismatch')
  if (got.params.length !== 42 || bytesToHex(got.params) !== bytesToHex(obj.params)) throw Error('params mismatch')
  console.log('✓ immutable binary PUT/GET verified across two client connections', obj.ref.key.length, WASM_CODE_HASH_HEX.slice(0, 12))
  // Repeated identical PUT is accepted (idempotent); different bytes under same
  // params must fail client-side verification before network.
  const put2 = await transportA.putImmutable(obj.ref, obj.params, obj.state)
  if (!put2.idempotent && put2.key !== put.key) throw Error('idempotent put mismatch')
  let rejected = false
  try {
    await transportA.putImmutable(obj.ref, obj.params, new TextEncoder().encode('free-media real peer object v2'))
  } catch (e) {
    rejected = e instanceof MediaError
  }
  if (!rejected) throw Error('tampered state was not rejected')
  console.log('✓ tampered PUT rejected')
  // A ref naming different state under the same params is rejected on get too.
  const wrongRef = { ...obj.ref, hash: new Uint8Array(32).fill(7) }
  try {
    verifyObjectState(wrongRef, state)
    throw Error('wrong ref accepted')
  } catch (e) {
    if (!(e instanceof MediaError)) throw e
  }
  console.log('✓ mismatched ref verification rejected')
  // Full FreeMedia v1 private pipeline over real contracts (small 70 KiB file).
  const fmA = new FreeMedia({ transport: transportA, retryAttempts: 2, retryBaseMs: 200 })
  const ctx = { conversationId: 'room-owner/general', authorId: 'author-peer-a', epoch: 1 }
  const bytes = new Uint8Array(70_000)
  for (let i = 0; i < bytes.length; i++) bytes[i] = (i * 31 + 7) & 0xff
  const job = await fmA.prepare(
    {
      name: 'peer-synthetic.bin',
      mime: 'application/octet-stream',
      bytes,
      thumbnail: { bytes: new Uint8Array(600).fill(9), mime: 'image/webp', width: 64, height: 64 },
    },
    { mode: 'private', ...ctx },
  )
  const ref = await fmA.upload(job.jobId, { commit: async () => {} })
  console.log('✓ private upload committed', job.objectCount, 'objects; reference bytes', JSON.stringify(ref).length)
  // Fresh client B downloads and verifies, proving sender app state is not needed.
  const fmB = new FreeMedia({ transport: transportB, retryAttempts: 2, retryBaseMs: 200 })
  const out = await fmB.download(ref, ctx)
  if (bytesToHex(out.bytes) !== bytesToHex(bytes)) throw Error('roundtrip mismatch')
  const thumb = await fmB.thumbnail(ref, ctx)
  if (thumb.bytes.length !== 600) throw Error('thumbnail mismatch')
  console.log('✓ private roundtrip download/thumbnail verified over real peer')
  // A different client with the wrong epoch context is rejected before fetch.
  try {
    await fmB.download(ref, { ...ctx, epoch: 2 })
    throw Error('wrong context accepted')
  } catch (e) {
    if (!(e instanceof MediaError)) throw e
  }
  console.log('✓ context binding enforced')
  // Fimgur public image flow over the same peer.
  const fctx = { mode: 'public', conversationId: 'fimgur', authorId: 'fimgur', epoch: 0 }
  const img = new Uint8Array(100_000)
  for (let i = 0; i < img.length; i++) img[i] = (i * 17 + 3) & 0xff
  const job2 = await fmA.prepare(
    {
      name: 'synthetic.webp',
      mime: 'image/webp',
      bytes: img,
      width: 640,
      height: 480,
      thumbnail: { bytes: new Uint8Array(500).fill(5), mime: 'image/webp', width: 160, height: 120 },
    },
    fctx,
  )
  const ref2 = await fmA.upload(job2.jobId)
  const fmC = new FreeMedia({ transport: transportB, retryAttempts: 2, retryBaseMs: 200 })
  const out2 = await fmC.download(ref2, fctx)
  if (bytesToHex(out2.bytes) !== bytesToHex(img)) throw Error('public image roundtrip mismatch')
  const thumb2 = await fmC.thumbnail(ref2, fctx)
  if (thumb2.bytes.length !== 500) throw Error('public thumbnail mismatch')
  console.log('✓ Fimgur public image roundtrip verified over real peer', job2.objectCount, 'objects')
} finally {
  node?.kill()
  rmSync(dir, { recursive: true, force: true })
}
