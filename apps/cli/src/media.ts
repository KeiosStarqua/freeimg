import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import {
  FreeMedia,
  FreenetMediaTransport,
  MemoryStore,
  WASM_CODE_HASH,
  openFreenetWs as openMediaWs,
} from '@freeimg/media'
import {
  FreeimgSocial,
  FreenetSocialTransport,
  SOCIAL_WASM_CODE_HASH,
  openFreenetWs as openSocialWs,
} from '@freeimg/protocol'

const mediaWasmPath = fileURLToPath(
  new URL('../../../packages/contract-artifacts/dist/freeimg-media-object.wasm', import.meta.url),
)
const socialWasmPath = fileURLToPath(
  new URL('../../../packages/contract-artifacts/dist/freeimg-social-object.wasm', import.meta.url),
)
const viewWasmPath = fileURLToPath(
  new URL('../../../packages/contract-artifacts/dist/freeimg-view-object.wasm', import.meta.url),
)

export async function makeMedia(peerPort: number, { store }: { store?: any } = {}) {
  const wasm = new Uint8Array(await readFile(mediaWasmPath))
  const transport = new FreenetMediaTransport({
    wasm,
    wasmHash: WASM_CODE_HASH,
    connect: () =>
      openMediaWs('ws://127.0.0.1:' + peerPort + '/v1/contract/command', { timeoutMs: 9000 }),
    timeoutMs: 30_000,
  })
  const fm = new FreeMedia({
    transport,
    store: store || new MemoryStore(),
    retryAttempts: 2,
    retryBaseMs: 700,
  })
  return { fm, transport, close: () => transport.resetClient() }
}

export async function makeSocial(peerPort: number) {
  const wasm = new Uint8Array(await readFile(socialWasmPath))
  const viewWasm = new Uint8Array(await readFile(viewWasmPath))
  const transport = new FreenetSocialTransport({
    wasm,
    wasmHash: SOCIAL_WASM_CODE_HASH,
    viewWasm,
    connect: () =>
      openSocialWs('ws://127.0.0.1:' + peerPort + '/v1/contract/command', { timeoutMs: 9000 }),
    timeoutMs: 45_000,
  })
  const social = new FreeimgSocial(transport)
  return { social, transport, close: () => transport.resetClient() }
}
