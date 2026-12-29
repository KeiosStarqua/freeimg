// @ts-nocheck
// Durable disk store for Node/custodian/CLI use. Never imported by the browser bundle.
import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync, readdirSync, rmSync, chmodSync, statSync } from 'node:fs'
import { join, resolve, basename } from 'node:path'
import { randomBytes } from 'node:crypto'
import { MemoryStore } from './store.ts'
import { MediaError } from './errors.ts'

const safeKey = (key) => {
  if (typeof key !== 'string' || !key || !/^[A-Za-z0-9_.:-]{1,200}$/.test(key)) throw new MediaError('INVALID', 'Invalid store key')
  return key
}

export class FileStore extends MemoryStore {
  constructor(dir) {
    super()
    this.dir = resolve(dir)
    mkdirSync(this.dir, { recursive: true, mode: 0o700 })
    this.objects = join(this.dir, 'objects')
    mkdirSync(this.objects, { recursive: true, mode: 0o700 })
    this.persistent = true
  }
  pathFor(key) {
    return join(this.objects, Buffer.from(safeKey(key), 'utf8').toString('base64url') + '.bin')
  }
  get(key) {
    const p = this.pathFor(key)
    if (!existsSync(p)) return undefined
    return new Uint8Array(readFileSync(p))
  }
  set(key, bytes) {
    const p = this.pathFor(key)
    const tmp = join(this.dir, '.' + basename(p) + '.' + randomBytes(6).toString('hex') + '.tmp')
    writeFileSync(tmp, bytes, { mode: 0o600 })
    renameSync(tmp, p)
    try {
      chmodSync(p, 0o600)
    } catch {}
  }
  delete(key) {
    const p = this.pathFor(key)
    if (existsSync(p)) rmSync(p)
  }
  list(prefix = '') {
    if (!existsSync(this.objects)) return []
    return readdirSync(this.objects)
      .filter((f) => f.endsWith('.bin'))
      .map((f) => Buffer.from(f.slice(0, -4), 'base64url').toString('utf8'))
      .filter((k) => k.startsWith(prefix))
  }
  byteSize() {
    if (!existsSync(this.objects)) return 0
    let n = 0
    for (const f of readdirSync(this.objects)) if (f.endsWith('.bin')) n += statSync(join(this.objects, f)).size
    return n
  }
}
