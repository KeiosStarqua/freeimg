import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

// Builds the Freenet website container: Vite (FREEIMG_WEBSITE=1) -> one
// self-contained apps/web/dist-website/index.html for `fdev website update`.
const web = fileURLToPath(new URL('..', import.meta.url))
const container = join(web, 'dist-container')
const client = join(container, 'client')
const website = join(web, 'dist-website')

const run = (cmd: string, args: string[], opts: import('node:child_process').SpawnOptions): Promise<void> =>
  new Promise((done, fail) => {
    const child = spawn(cmd, args, { stdio: 'inherit', ...opts })
    child.on('error', fail)
    child.on('exit', (code) => (code === 0 ? done() : fail(new Error(`${cmd} ${args.join(' ')} exited with ${code}`))))
  })

await run('pnpm', ['exec', 'vite', 'build'], { cwd: web, env: { ...process.env, FREEIMG_WEBSITE: '1' } })

let html: string
try {
  html = await readFile(join(client, '_shell.html'), 'utf8')
} catch {
  throw new Error(`Missing ${join(client, '_shell.html')}; the container build did not emit the SPA shell`)
}

const asset = (href: string): string => {
  const path = resolve(client, href.replace(/^\/+/, '').split(/[?#]/)[0])
  if (!path.startsWith(client + sep)) throw new Error(`Asset escapes build output: ${href}`)
  return readFileSync(path, 'utf8')
}
const attr = (tag: string, name: string): string | null => {
  const match = tag.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))
  return match ? (match[1] ?? match[2] ?? match[3] ?? null) : null
}
const rels = (tag: string): string[] => (attr(tag, 'rel') ?? '').toLowerCase().split(/\s+/)

html = html.replace(/<link\b[^>]*>/gi, (tag) => {
  const rel = rels(tag)
  if (rel.includes('manifest') || rel.includes('modulepreload')) return ''
  if (!rel.includes('stylesheet')) return tag
  const href = attr(tag, 'href')
  if (!href) throw new Error(`Stylesheet without href: ${tag}`)
  return `<style>${asset(href).replace(/<\/style/gi, '<\\/style')}</style>`
})

html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (tag, attrs, body) => {
  const src = attr(attrs, 'src')
  if (!src) {
    if (/data-tsr-stream-part/.test(attrs)) {
      return `<script${attrs}>${body
        .replace(/preloads:(\$R\[\d+\])=\["[^"]*"\]/g, 'preloads:$1=[]')
        .replace(/scripts:(\$R\[\d+\])=\[\$R\[\d+\]=\{attrs:\$R\[\d+\]=\{[^}]*\}\}\]/g, 'scripts:$1=[]')
        .replace(/css:(\$R\[\d+\])=\["[^"]*"\]/g, 'css:$1=[]')
        .replaceAll('</script', '<\\/script')}</script>`
    }
    return tag
  }
  if (!src.startsWith('/assets/')) throw new Error(`Unexpected external script: ${tag}`)
  return `<script type="module">${asset(src).replace(/<\/script/gi, '<\\/script')}</script>`
})

const external = [
  /<link\b[^>]*\brel\s*=\s*["']?stylesheet/i,
  /<script\b[^>]*\bsrc\s*=/i,
  /\/assets\/[A-Za-z0-9_.-]+\.(?:js|css|wasm)/,
  /\b(?:src|href)\s*=\s*["']?\/(?:assets\/|[^"'>\s]*\.(?:js|css|wasm))/i,
].map((re) => html.match(re)?.[0]).filter(Boolean)
if (external.length) {
  throw new Error('External asset reference remains in container HTML: ' + external.join(' | '))
}

await rm(website, { recursive: true, force: true })
await mkdir(website, { recursive: true })
await writeFile(join(website, 'index.html'), html)
console.log('Static container ready', html.length, 'characters')
