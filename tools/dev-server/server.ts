// Local loopback server: serves the built SPA and bridges /media/* to the
// local Freenet node. Binds 127.0.0.1 only; every request must be same-origin
// and media requests need the per-session token injected into the shell.
import { createServer } from 'node:http'
import { readFile, readdir, stat } from 'node:fs/promises'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  FreenetMediaTransport,
  openFreenetWs,
  WASM_CODE_HASH,
  MediaError,
  b64uDecode,
  b64uEncode,
  validateRefShape,
} from '@freeimg/media'
import {
  FreenetSocialTransport,
  SOCIAL_WASM_CODE_HASH,
  VIEW_WASM_CODE_HASH,
} from '@freeimg/protocol'

const run = promisify(execFile)
const root = fileURLToPath(new URL('../..', import.meta.url))
const webDir = join(root, 'apps', 'web')
const artifact = join(root, 'packages', 'contract-artifacts', 'dist', 'freeimg-media-object.wasm')
const socialArtifact = join(root, 'packages', 'contract-artifacts', 'dist', 'freeimg-social-object.wasm')
const viewArtifact = join(root, 'packages', 'contract-artifacts', 'dist', 'freeimg-view-object.wasm')

const types: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  mjs: 'text/javascript; charset=utf-8',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  webmanifest: 'application/manifest+json',
  wasm: 'application/wasm',
}

let built: Promise<{ shell: string; csp: string; distClient: string }> | null = null

async function newestMtime(path: string): Promise<number> {
  let newest = 0
  let info
  try {
    info = await stat(path)
  } catch {
    return 0
  }
  if (info.isFile()) return info.mtimeMs
  if (!info.isDirectory()) return 0
  for (const name of await readdir(path)) {
    if (name === 'node_modules' || name === 'dist' || name === 'dist-container' || name === 'dist-website') continue
    newest = Math.max(newest, await newestMtime(join(path, name)))
  }
  return newest
}

async function buildShell() {
  if (built) return built
  built = (async () => {
    const distClient = join(webDir, 'dist', 'client')
    const artifacts = [join(distClient, '_shell.html')]
    const inputs = [
      join(webDir, 'src'),
      join(webDir, 'package.json'),
      join(webDir, 'vite.config.ts'),
      artifact,
      socialArtifact,
      viewArtifact,
    ]
    let outputTime = 0
    for (const path of artifacts) {
      try {
        outputTime = Math.min(outputTime || Infinity, (await stat(path)).mtimeMs)
      } catch {
        outputTime = 0
        break
      }
    }
    let inputTime = 0
    for (const path of inputs) inputTime = Math.max(inputTime, await newestMtime(path))
    if (!outputTime || inputTime > outputTime) {
      await run('pnpm', ['--filter', '@freeimg/web', 'run', 'build'], { cwd: root })
    }
    const shell = await readFile(join(distClient, '_shell.html'), 'utf8')
    const hashes: string[] = []
    for (const match of shell.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
      hashes.push("'sha256-" + createHash('sha256').update(match[1]).digest('base64') + "'")
    }
    const csp =
      "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; " +
      'script-src ' +
      ["'self'", ...hashes].join(' ') +
      "; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' https://i.imgur.com"
    return { shell, csp, distClient }
  })()
  try {
    return await built
  } catch (e) {
    built = null
    throw e
  }
}

function sendHeaders(res: any, csp: string) {
  res.setHeader('Content-Security-Policy', csp)
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Cache-Control', 'no-store')
}

async function staticFile(dist: string, pathname: string) {
  const clean = decodeURIComponent(pathname)
  if (!clean.startsWith('/') || clean.includes('..') || clean.includes('\\')) return null
  const file = resolve(dist, '.' + clean)
  if (!file.startsWith(resolve(dist) + '/')) return null
  try {
    const info = await stat(file)
    if (!info.isFile()) return null
    const ext = file.split('.').pop() || ''
    return { bytes: await readFile(file), type: types[ext] || 'application/octet-stream' }
  } catch {
    return null
  }
}

async function readBody(req: any, maxBytes: number) {
  if (req.method === 'GET' || req.method === 'HEAD') return undefined
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > maxBytes) throw new MediaError('TOO_LARGE', 'Request too large')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

function wireRef(r: any) {
  return validateRefShape({
    code: b64uDecode(r?.code),
    key: b64uDecode(r?.key),
    kind: r?.kind,
    len: r?.len,
    hash: b64uDecode(r?.hash),
  })
}

export type DevServerClient = {
  mediaPut(p: any): Promise<any>
  mediaGet(p: any): Promise<any>
  socialPut?(p: any): Promise<any>
  socialUpdate?(p: any): Promise<any>
  socialGet?(p: any): Promise<any>
}

async function makeClient(peerPort: number): Promise<DevServerClient> {
  const wasm = new Uint8Array(await readFile(artifact))
  const mediaTransport = () =>
    new FreenetMediaTransport({
      wasm,
      wasmHash: WASM_CODE_HASH,
      connect: () => openFreenetWs('ws://127.0.0.1:' + peerPort + '/v1/contract/command', { timeoutMs: 9000 }),
      timeoutMs: 30_000,
    })
  // Separate connections keep browsing GETs off the serialized PUT queue.
  const writeTransport = mediaTransport()
  const readTransport = mediaTransport()
  const socialWasm = new Uint8Array(await readFile(socialArtifact))
  const viewWasm = new Uint8Array(await readFile(viewArtifact))
  const social = new FreenetSocialTransport({
    wasm: socialWasm,
    wasmHash: SOCIAL_WASM_CODE_HASH,
    viewWasm,
    viewWasmHash: VIEW_WASM_CODE_HASH,
    connect: () => openFreenetWs('ws://127.0.0.1:' + peerPort + '/v1/contract/command', { timeoutMs: 9000 }),
    timeoutMs: 45_000,
  })
  return {
    async mediaPut(p: any) {
      const ref = wireRef(p?.ref)
      const params = b64uDecode(p?.params)
      const state = b64uDecode(p?.state)
      const out = await writeTransport.putImmutable(ref, params, state)
      return { key: out.key, idempotent: !!out.idempotent }
    },
    async mediaGet(p: any) {
      const ref = wireRef(p?.ref)
      const out = await readTransport.get(ref)
      return { state: b64uEncode(out.state), params: b64uEncode(out.params) }
    },
    async socialPut(p: any) {
      return social.put(b64uDecode(p?.params), b64uDecode(p?.state))
    },
    async socialUpdate(p: any) {
      return social.update(b64uDecode(p?.params), b64uDecode(p?.state))
    },
    async socialGet(p: any) {
      const state = await social.get(b64uDecode(p?.params))
      return { state: state ? b64uEncode(state) : null }
    },
  }
}

export async function serve({
  port = Number(process.env.PORT || 8789),
  peerPort = Number(process.env.FREENET_PORT || 7509),
  client = null as null | DevServerClient,
  quiet = false,
}: {
  port?: number
  peerPort?: number
  client?: null | DevServerClient
  quiet?: boolean
} = {}) {
  const build = await buildShell()
  const mediaClient = client || (await makeClient(peerPort))
  const token = randomBytes(32).toString('hex')
  const shell = build.shell.replace('<head>', `<head><meta name="freeimg-token" content="${token}">`)
  const server = createServer(async (req, res) => {
    const host = '127.0.0.1:' + server.address()!.port
    sendHeaders(res, build.csp)
    const json = (data: any, status = 200) => {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(data))
    }
    if (
      req.headers.host !== host ||
      (req.headers.origin && req.headers.origin !== 'http://' + host) ||
      ['cross-site', 'same-site'].includes(String(req.headers['sec-fetch-site'] || ''))
    )
      return json({ error: 'Local origin required', code: 'UNAUTHENTICATED' }, 403)
    try {
      const pathname = (req.url || '/').split('?')[0]
      const bridge = /^\/(media|social)\/(put|update|get)$/.exec(pathname)
      if (bridge) {
        if (req.method !== 'POST') return json({ error: 'Method not allowed', code: 'INVALID' }, 405)
        const given = req.headers['x-freeimg']
        const okToken =
          typeof given === 'string' &&
          given.length === token.length &&
          timingSafeEqual(Buffer.from(given), Buffer.from(token))
        if (!okToken) return json({ error: 'Reload Freeimg to reconnect.', code: 'UNAUTHENTICATED' }, 403)
        if (req.headers['content-type'] !== 'application/json')
          return json({ error: 'JSON required', code: 'INVALID' }, 415)
        const body = await readBody(req, 2_000_000)
        try {
          const payload = JSON.parse(body!.toString('utf8'))
          let out: any
          if (bridge[1] === 'media') {
            out =
              bridge[2] === 'put' ? await mediaClient.mediaPut(payload) : await mediaClient.mediaGet(payload)
          } else {
            const call =
              bridge[2] === 'put'
                ? mediaClient.socialPut
                : bridge[2] === 'update'
                  ? mediaClient.socialUpdate
                  : mediaClient.socialGet
            if (!call) throw new MediaError('UNSUPPORTED', 'Social bridge unavailable')
            out = await call.call(mediaClient, payload)
          }
          return json(out)
        } catch (e: any) {
          return json({ error: e?.message || 'Bridge request failed', code: e?.code || 'INVALID' }, 400)
        }
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return json({ error: 'Unknown path' }, 404)
      if (pathname.startsWith('/assets/')) {
        if (!/^\/assets\/[A-Za-z0-9_.-]+$/.test(pathname)) return json({ error: 'Unknown path' }, 404)
        const file = await staticFile(build.distClient, pathname)
        if (!file) return json({ error: 'Unknown path' }, 404)
        res.writeHead(200, { 'Content-Type': file.type })
        res.end(file.bytes)
        return
      }
      if (!/\.[A-Za-z0-9]+$/.test(pathname)) {
        res.writeHead(200, { 'Content-Type': types.html })
        res.end(shell)
        return
      }
      const file = await staticFile(build.distClient, pathname)
      if (!file) return json({ error: 'Unknown path' }, 404)
      res.writeHead(200, { 'Content-Type': file.type })
      res.end(file.bytes)
    } catch (e: any) {
      json({ error: e?.message || 'Request failed', code: e?.code || 'INVALID' }, 400)
    }
  })
  await new Promise<void>((ok, fail) => server.once('error', fail).listen(port, '127.0.0.1', ok))
  if (!quiet) console.log('Freeimg · http://127.0.0.1:' + (server.address() as any).port + '/')
  return server
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.umask(0o077)
  await serve()
}
