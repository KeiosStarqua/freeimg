#!/usr/bin/env node
// Fimgur CLI: upload images to Freenet via FreeMedia and download shared ones.
import { readFile, writeFile, stat } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FreeMedia, FreenetMediaTransport, openFreenetWs, WASM_CODE_HASH } from '@fimgur/media'
import { FIMGUR_CONTEXT, uploadPublicImage, parseShareInput, shareUrl, DEFAULT_BASE_URL } from '@fimgur/core'

const wasmPath = fileURLToPath(new URL('../../../packages/contract-artifacts/dist/fimgur-media-object.wasm', import.meta.url))
const MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
}

function parseArgs(argv: string[]) {
  const out: { _: string[]; [k: string]: any } = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a.startsWith('--')) {
      const key = a.slice(2)
      const next = argv[i + 1]
      if (next !== undefined && !next.startsWith('--')) {
        out[key] = next
        i++
      } else out[key] = true
    } else out._.push(a)
  }
  return out
}

function usage() {
  console.log(`Fimgur CLI
  fimgur upload <image> [--peer-port 7509] [--base ${DEFAULT_BASE_URL}] [--name name]
  fimgur download <share-url|token|reference.json> [--out file] [--peer-port 7509]`)
}

async function makeMedia(peerPort: number) {
  const wasm = new Uint8Array(await readFile(wasmPath))
  const transport = new FreenetMediaTransport({
    wasm,
    wasmHash: WASM_CODE_HASH,
    connect: () => openFreenetWs('ws://127.0.0.1:' + peerPort + '/v1/contract/command', { timeoutMs: 9000 }),
    timeoutMs: 30_000,
  })
  const fm = new FreeMedia({ transport, retryAttempts: 2, retryBaseMs: 700 })
  return { fm, close: () => transport.resetClient() }
}

const args = parseArgs(process.argv.slice(2))
const command = args._[0]
const peerPort = Number(args['peer-port'] || process.env.FREENET_PORT || 7509)

if (!command || args.help) {
  usage()
  process.exit(command ? 0 : 1)
}

if (command === 'upload') {
  const input = args._[1]
  if (!input) throw Error('Missing image path')
  const bytes = new Uint8Array(await readFile(input))
  const name = typeof args.name === 'string' ? args.name : basename(input)
  const ext = (input.split('.').pop() || '').toLowerCase()
  const mime = MIME[ext]
  if (!mime) throw Error('Unsupported image extension (use png, jpg, jpeg, webp or gif)')
  const { fm, close } = await makeMedia(peerPort)
  try {
    const out = await uploadPublicImage(fm, { name, mime, bytes, width: null, height: null })
    const url = shareUrl(out.reference, typeof args.base === 'string' ? args.base : DEFAULT_BASE_URL)
    console.log(`Uploaded ${name} (${bytes.length} bytes)`)
    console.log('Share: ' + url)
    console.log('Reference: ' + JSON.stringify(out.reference))
  } finally {
    close()
  }
} else if (command === 'download') {
  const input = args._[1]
  if (!input) throw Error('Missing share link, token or reference')
  let reference: Record<string, unknown>
  if (input.trim().startsWith('{')) {
    reference = JSON.parse(input)
  } else if (await stat(input).then((s) => s.isFile()).catch(() => false)) {
    reference = JSON.parse(await readFile(input, 'utf8'))
  } else {
    reference = parseShareInput(input)
  }
  const { fm, close } = await makeMedia(peerPort)
  try {
    const out = await fm.download(reference, FIMGUR_CONTEXT)
    const target = resolve(typeof args.out === 'string' ? args.out : basename(out.manifest.name || 'image'))
    await writeFile(target, out.bytes, { mode: 0o600 })
    console.log(`Saved ${out.bytes.length} bytes to ${target}`)
  } finally {
    close()
  }
} else {
  usage()
  process.exit(1)
}
