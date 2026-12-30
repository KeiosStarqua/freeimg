import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

export function configDir(): string {
  return process.env.FREEIMG_CONFIG_DIR || join(homedir(), '.config', 'freeimg')
}

export function collectionsFile(): string {
  return process.env.FREEIMG_COLLECTIONS_FILE || join(configDir(), 'collections.json')
}

export function stateFile(): string {
  return process.env.FREEIMG_STATE_FILE || join(configDir(), 'state.json')
}

async function readJsonObject(file: string): Promise<Record<string, any>> {
  try {
    const raw = JSON.parse(await readFile(file, 'utf8'))
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  } catch {
    return {}
  }
}

async function writeJson(file: string, value: unknown) {
  await mkdir(dirname(file), { recursive: true, mode: 0o700 })
  await writeFile(file, JSON.stringify(value), { mode: 0o600 })
  try {
    await chmod(file, 0o600)
  } catch {}
}

async function readCollectionMap(): Promise<Record<string, any[]>> {
  return readJsonObject(collectionsFile()) as Record<string, any[]>
}

export async function loadCollectionIds(owner: string): Promise<string[]> {
  const map = await readCollectionMap()
  const list = Array.isArray(map[owner]) ? map[owner] : []
  const ids = list.map((x: any) => (typeof x === 'string' ? x : x?.id)).filter((x): x is string => typeof x === 'string')
  return [...new Set(['bookmarks', ...ids])]
}

export async function loadCollectionSummaries(owner: string): Promise<any[]> {
  const map = await readCollectionMap()
  return Array.isArray(map[owner]) ? map[owner] : []
}

export async function rememberCollection(owner: string, summary: { id: string; name?: string; visibility?: string; description?: string }) {
  const map = await readCollectionMap()
  const list = Array.isArray(map[owner]) ? map[owner] : []
  const next = [...list.filter((x: any) => (typeof x === 'string' ? x : x?.id) !== summary.id), summary]
  map[owner] = next
  await writeJson(collectionsFile(), map)
}

export async function forgetCollection(owner: string, id: string) {
  const map = await readCollectionMap()
  const list = Array.isArray(map[owner]) ? map[owner] : []
  map[owner] = list.filter((x: any) => (typeof x === 'string' ? x : x?.id) !== id)
  await writeJson(collectionsFile(), map)
}

// Browser-local equivalents (following, publishers, moderators, blocked, muted).
const LIST_NAMES = ['following', 'followingTags', 'publishers', 'moderators', 'blocked', 'muted'] as const
export type ListName = (typeof LIST_NAMES)[number]

export async function loadLocalList(name: ListName): Promise<string[]> {
  const raw = await readJsonObject(stateFile())
  const list = raw[name]
  return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : []
}

export async function saveLocalList(name: ListName, values: string[]) {
  if (!LIST_NAMES.includes(name)) throw new Error('Unknown local list: ' + name)
  const raw = await readJsonObject(stateFile())
  raw[name] = [...new Set(values)].sort()
  await writeJson(stateFile(), raw)
}

export async function setLocalListItem(name: ListName, id: string, active: boolean) {
  const list = await loadLocalList(name)
  await saveLocalList(name, active ? [...list, id] : list.filter((x) => x !== id))
}

export async function knownPublishers(ownId?: string, extra: string[] = []): Promise<string[]> {
  const all = new Set<string>([
    ...(await loadLocalList('following')),
    ...(await loadLocalList('publishers')),
    ...extra,
  ])
  if (ownId) all.add(ownId)
  return [...all]
}
