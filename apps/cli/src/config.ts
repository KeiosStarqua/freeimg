import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

export function configDir(): string {
  return process.env.FIMGUR_CONFIG_DIR || join(homedir(), '.config', 'fimgur')
}

export function collectionsFile(): string {
  return process.env.FIMGUR_COLLECTIONS_FILE || join(configDir(), 'collections.json')
}

async function readCollectionMap(): Promise<Record<string, any[]>> {
  try {
    const raw = JSON.parse(await readFile(collectionsFile(), 'utf8'))
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  } catch {
    return {}
  }
}

export async function loadCollectionIds(owner: string): Promise<string[]> {
  const map = await readCollectionMap()
  const list = Array.isArray(map[owner]) ? map[owner] : []
  const ids = list.map((x: any) => (typeof x === 'string' ? x : x?.id)).filter((x): x is string => typeof x === 'string')
  return [...new Set(['bookmarks', ...ids])]
}

export async function rememberCollection(owner: string, summary: { id: string; name?: string; visibility?: string }) {
  const map = await readCollectionMap()
  const list = Array.isArray(map[owner]) ? map[owner] : []
  const next = [...list.filter((x: any) => (typeof x === 'string' ? x : x?.id) !== summary.id), summary]
  map[owner] = next
  const file = collectionsFile()
  await mkdir(dirname(file), { recursive: true, mode: 0o700 })
  await writeFile(file, JSON.stringify(map), { mode: 0o600 })
  try {
    await chmod(file, 0o600)
  } catch {}
}
