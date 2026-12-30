// Local encrypted record of sent private messages (mirrors web outbox.ts).
import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { openPrivateCollection, sealPrivateCollection, type KeyPair } from '@freeimg/protocol'

const MAX_ENTRIES = 200

export interface SentMessage {
  record: any
  plaintext: string
}

export function outboxPath(keyFile: string): string {
  return resolve(keyFile).replace(/\.json$/i, '') + '.outbox.json'
}

export async function readSentMessages(key: KeyPair, path: string): Promise<SentMessage[]> {
  try {
    const raw = JSON.parse(await readFile(path, 'utf8'))
    const sealed = raw?.sealed
    if (!sealed) return []
    const plain = openPrivateCollection(key.secretKey, key.publicKeyHex, 'outbox', sealed) as {
      entries?: SentMessage[]
    }
    return Array.isArray(plain.entries)
      ? plain.entries.filter((e) => e && e.record && typeof e.plaintext === 'string')
      : []
  } catch {
    return []
  }
}

export async function saveSentMessage(
  key: KeyPair,
  path: string,
  record: any,
  plaintext: string,
): Promise<void> {
  try {
    const prev = (await readSentMessages(key, path)).filter((m) => m.record.messageId !== record.messageId)
    const entries = [...prev, { record, plaintext }].slice(-MAX_ENTRIES)
    const sealed = sealPrivateCollection(key.secretKey, key.publicKeyHex, 'outbox', {
      name: '',
      entries,
    })
    const file = resolve(path)
    await mkdir(dirname(file), { recursive: true, mode: 0o700 })
    await writeFile(file, JSON.stringify({ v: 1, owner: key.publicKeyHex, sealed }) + '\n', { mode: 0o600 })
    try {
      await chmod(file, 0o600)
    } catch {}
  } catch {
    // A sent message is already published; local outbox persistence is best-effort.
  }
}
