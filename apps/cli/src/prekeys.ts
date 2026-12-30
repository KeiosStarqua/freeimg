// Persistent per-identity private prekey store for CLI forward-secret messages.
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { randomBytes } from 'node:crypto'
import { MemoryPrekeyStore, type PrekeyStore } from '@freeimg/protocol'

function resolvePrekeyPath(keyFile: string) {
  return keyFile.replace(/\.json$/i, '') + '.prekeys.json'
}

export function prekeyStorePath(keyFile: string) {
  return resolvePrekeyPath(keyFile)
}

export class FilePrekeyStore implements PrekeyStore {
  path: string
  owner: string
  inner: MemoryPrekeyStore
  private persistPending = false

  constructor(path: string, owner: string) {
    this.path = path
    this.owner = owner
    let snapshot: Record<string, string> | undefined
    try {
      if (existsSync(path)) {
        const raw = JSON.parse(readFileSync(path, 'utf8'))
        if (raw && raw.v === 1 && raw.owner === owner && raw.keys && typeof raw.keys === 'object') {
          snapshot = raw.keys
        }
      }
    } catch {
      snapshot = undefined
    }
    this.inner = new MemoryPrekeyStore(snapshot)
  }

  private persist() {
    if (this.persistPending) return
    this.persistPending = true
    try {
      mkdirSync(dirname(this.path), { recursive: true, mode: 0o700 })
      const tmp = this.path + '.tmp-' + randomBytes(4).toString('hex')
      writeFileSync(
        tmp,
        JSON.stringify({ v: 1, owner: this.owner, keys: this.inner.snapshot() }) + '\n',
        { mode: 0o600 },
      )
      renameSync(tmp, this.path)
      try {
        chmodSync(this.path, 0o600)
      } catch {}
    } finally {
      this.persistPending = false
    }
  }

  get(key: string) {
    return this.inner.get(key)
  }

  set(key: string, bytes: Uint8Array) {
    this.inner.set(key, bytes)
    this.persist()
  }

  delete(key: string) {
    this.inner.delete(key)
    this.persist()
  }
}

export function filePrekeyStoreFor(keyFile: string, owner: string): FilePrekeyStore {
  return new FilePrekeyStore(resolvePrekeyPath(keyFile), owner)
}
