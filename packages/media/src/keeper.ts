// @ts-nocheck
// FreeMedia Keeper: track pinned media, probe shard health, repair and back up.
import { MediaError } from './errors.ts'
import { b64uEncode, bytesToHex, refKey } from './protocol.ts'
import { sha256 } from './crypto.ts'

const enc = new TextEncoder()
const dec = new TextDecoder('utf-8', { fatal: true })
const STATUSES = ['VERIFIED', 'DEGRADED', 'UNRECOVERABLE_OBSERVED', 'MANIFEST_UNAVAILABLE']

function errorCode(e) {
  if (e instanceof MediaError) return e.code
  if (e && typeof e === 'object' && typeof e.code === 'string') return e.code
  return String(e?.message || e)
}

export class Keeper {
  constructor({ fm, store = fm?.store, transport = null, now = () => Date.now() } = {}) {
    if (!fm) throw new MediaError('INVALID', 'Keeper requires a FreeMedia instance')
    if (!store) throw new MediaError('INVALID', 'Keeper requires a store')
    this.fm = fm
    this.store = store
    this.transport = transport
    this.now = now
  }

  _get(key) {
    try {
      return this.store.get(key)
    } catch {
      return undefined
    }
  }

  _json(key) {
    const bytes = this._get(key)
    if (!bytes) return null
    try {
      return JSON.parse(dec.decode(bytes))
    } catch {
      return null
    }
  }

  _putJson(key, value) {
    this.store.set(key, enc.encode(JSON.stringify(value)))
  }

  _mediaKey(mediaIdHex) {
    return 'keeper:media:' + mediaIdHex
  }

  _inputFor(item) {
    if (item.reference && typeof item.reference === 'object') return item.reference
    return item.mediaId
  }

  async track(recordOrReference, { label, tags = [], retentionDays } = {}) {
    const info = await this.fm.describe(recordOrReference, { requireContext: false })
    const desc = info.descriptor
    const mediaIdHex = bytesToHex(desc.mediaId)
    const policy = retentionDays === undefined ? {} : { retentionDays }
    const pin = await this.fm.pin(recordOrReference, policy)
    const manifest = info.manifest
    const objectKeys = [desc.manifest]
    if (manifest?.thumbnail?.ref) objectKeys.push(manifest.thumbnail.ref)
    if (manifest?.stripes) for (const stripe of manifest.stripes) for (const slot of stripe.slots) objectKeys.push(slot.ref)
    let reference = recordOrReference
    if (typeof recordOrReference === 'string' && recordOrReference.trim().startsWith('{')) {
      try {
        reference = JSON.parse(recordOrReference)
      } catch {}
    }
    const meta = {
      v: 1,
      mediaId: mediaIdHex,
      mediaIdB64: pin.mediaId || b64uEncode(desc.mediaId),
      reference,
      label: label ?? manifest?.name ?? '',
      tags: [...tags],
      addedAt: this.now(),
      pinnedAt: this.now(),
      retentionUntil: pin.retentionUntil,
      objectCount: objectKeys.length,
      objectKeys: [...new Set(objectKeys.map(refKey))],
      name: manifest?.name ?? null,
      mime: manifest?.mime ?? null,
      size: manifest?.originalSize ?? null,
      width: manifest?.width ?? null,
      height: manifest?.height ?? null,
      lastCheckAt: null,
      lastStatus: null,
    }
    this._putJson(this._mediaKey(mediaIdHex), meta)
    return this._summary(meta)
  }

  _listMeta() {
    const keys = this.store.list ? this.store.list('keeper:media:') : []
    const out = []
    for (const key of keys) {
      const meta = this._json(key)
      if (meta) out.push(meta)
    }
    out.sort((a, b) => (a.addedAt ?? 0) - (b.addedAt ?? 0))
    return out
  }

  list() {
    return this._listMeta().map((meta) => this._summary(meta))
  }

  _summary(meta) {
    return {
      mediaId: meta.mediaId,
      mediaIdB64: meta.mediaIdB64,
      label: meta.label,
      tags: meta.tags || [],
      addedAt: meta.addedAt,
      name: meta.name ?? null,
      mime: meta.mime ?? null,
      size: meta.size ?? null,
      objectCount: meta.objectCount ?? 0,
      lastCheckAt: meta.lastCheckAt ?? null,
      lastStatus: meta.lastStatus ?? null,
    }
  }

  _saveMeta(meta) {
    this._putJson(this._mediaKey(meta.mediaId), meta)
  }

  async check({ limit, budgetBytes, signal, mediaIds } = {}) {
    let items = this._listMeta()
    if (Array.isArray(mediaIds) && mediaIds.length) {
      const wanted = new Set(mediaIds)
      items = items.filter((m) => wanted.has(m.mediaId) || wanted.has(m.mediaIdB64))
    }
    if (Number.isFinite(limit)) items = items.slice(0, Math.max(0, limit))
    const checkedAt = this.now()
    const results = []
    const summary = Object.fromEntries(STATUSES.map((s) => [s, 0]))
    for (const meta of items) {
      let result
      try {
        result = await this.fm.probe(this._inputFor(meta), { budgetBytes, signal })
      } catch (e) {
        result = {
          mediaId: meta.mediaIdB64 || meta.mediaId,
          manifestAvailable: false,
          status: 'MANIFEST_UNAVAILABLE',
          error: errorCode(e),
          checkedAt,
          stripes: [],
          objects: [],
        }
      }
      const status = STATUSES.includes(result.status) ? result.status : 'DEGRADED'
      const stripes = result.stripes || []
      const shardHealth = {
        totalStripes: stripes.length,
        recoverableStripes: stripes.filter((s) => s.recoverable).length,
        totalShards: stripes.reduce((n, s) => n + (s.k + s.m), 0),
        verifiedShards: stripes.reduce((n, s) => n + s.verified, 0),
        missingShards: stripes.reduce((n, s) => n + (s.k + s.m - s.verified), 0),
      }
      const report = {
        mediaId: meta.mediaId,
        mediaIdB64: result.mediaId || meta.mediaIdB64,
        label: meta.label,
        tags: meta.tags || [],
        status,
        manifestAvailable: result.manifestAvailable,
        ...(result.error ? { error: result.error } : {}),
        stripes,
        shardHealth,
        thumbnail: result.thumbnail ?? null,
        checkedAt: result.checkedAt ?? checkedAt,
        budgetUsed: result.budgetUsed ?? 0,
      }
      summary[status]++
      results.push(report)
      meta.lastCheckAt = checkedAt
      meta.lastStatus = status
      meta.lastCheck = {
        status,
        manifestAvailable: result.manifestAvailable,
        ...(result.error ? { error: result.error } : {}),
        shardHealth,
      }
      this._saveMeta(meta)
    }
    const report = { checkedAt, total: results.length, summary, items: results }
    this._putJson('keeper:last-check', report)
    return report
  }

  async repair({ limit, budgetBytes, signal, mediaIds, all = false } = {}) {
    let items = this._listMeta()
    if (Array.isArray(mediaIds) && mediaIds.length) {
      const wanted = new Set(mediaIds)
      items = items.filter((m) => wanted.has(m.mediaId) || wanted.has(m.mediaIdB64))
    }
    if (!all) items = items.filter((m) => m.lastStatus !== 'VERIFIED')
    if (Number.isFinite(limit)) items = items.slice(0, Math.max(0, limit))
    const repairedAt = this.now()
    const summary = { VERIFIED: 0, DEGRADED: 0, UNRECOVERABLE_OBSERVED: 0, ERROR: 0, repairedObjects: 0, unrecoverableItems: 0 }
    const results = []
    for (const meta of items) {
      let result
      try {
        result = await this.fm.repair(this._inputFor(meta), { budgetBytes, signal })
      } catch (e) {
        result = {
          mediaId: meta.mediaIdB64 || meta.mediaId,
          repaired: [],
          unrecoverable: [],
          status: 'ERROR',
          error: errorCode(e),
        }
      }
      const status = ['VERIFIED', 'DEGRADED', 'UNRECOVERABLE_OBSERVED'].includes(result.status) ? result.status : 'ERROR'
      const repaired = result.repaired || []
      const unrecoverable = result.unrecoverable || []
      if (status !== 'ERROR') summary[status]++
      else summary.ERROR++
      summary.repairedObjects += repaired.length
      if (unrecoverable.length) summary.unrecoverableItems++
      const report = {
        mediaId: meta.mediaId,
        mediaIdB64: result.mediaId || meta.mediaIdB64,
        label: meta.label,
        status,
        repaired,
        unrecoverable,
        ...(result.error ? { error: result.error } : {}),
        budgetUsed: result.budgetUsed ?? 0,
      }
      results.push(report)
      meta.lastRepairAt = repairedAt
      meta.lastStatus = status
      this._saveMeta(meta)
    }
    const report = { repairedAt, total: results.length, summary, items: results }
    this._putJson('keeper:last-repair', report)
    return report
  }

  async backup(destDir) {
    const fs = await import('node:fs/promises')
    const path = await import('node:path')
    if (!destDir) throw new MediaError('INVALID', 'Backup destination required')
    const dest = path.resolve(String(destDir))
    await fs.mkdir(dest, { recursive: true, mode: 0o700 })
    try {
      await fs.chmod(dest, 0o700)
    } catch {}
    const storeDir = path.join(dest, 'store')
    await fs.mkdir(storeDir, { recursive: true, mode: 0o700 })
    const keys = this.store.list ? this.store.list('') : []
    const files = []
    let totalBytes = 0
    for (const key of keys) {
      const bytes = this.store.get(key)
      if (!(bytes instanceof Uint8Array)) continue
      const name = Buffer.from(key, 'utf8').toString('base64url') + '.bin'
      await fs.writeFile(path.join(storeDir, name), bytes, { mode: 0o600 })
      files.push({ key, file: 'store/' + name, size: bytes.length, sha256: bytesToHex(sha256(bytes)) })
      totalBytes += bytes.length
    }
    files.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    const tracked = this.list()
    const body = {
      v: 1,
      createdAt: this.now(),
      tracked,
      files: files.map(({ key, file, size, sha256 }) => ({ key, file, size, sha256 })),
      totalBytes,
    }
    const checksum = bytesToHex(sha256(enc.encode(JSON.stringify(body))))
    const manifest = { ...body, checksum }
    await fs.writeFile(path.join(dest, 'keeper-backup.json'), JSON.stringify(manifest), { mode: 0o600 })
    return { dir: dest, tracked: tracked.length, files: files.length, bytes: totalBytes, checksum }
  }

  async runOnce({ check = true, repair = false, limit, budgetBytes, signal } = {}) {
    const checkReport = check ? await this.check({ limit, budgetBytes, signal }) : null
    const repairReport = repair ? await this.repair({ limit, budgetBytes, signal }) : null
    return { check: checkReport, repair: repairReport }
  }
}
