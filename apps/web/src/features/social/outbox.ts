// Local-only encrypted record of messages sent from this browser. Only the
// identity key can open it; nothing is published beyond the normal inbox record.
import { openPrivateCollection, sealPrivateCollection, type KeyPair } from '@freeimg/protocol'
import type { PrivateMessageRecord } from './types.ts'

const KEY_PREFIX = 'freeimg.outbox.v1:'
const MAX_ENTRIES = 200

export interface SentMessage {
  record: PrivateMessageRecord
  plaintext: string
}

function storageKey(owner: string) {
  return KEY_PREFIX + owner
}

export function readSentMessages(key: KeyPair): SentMessage[] {
  try {
    const raw = localStorage.getItem(storageKey(key.publicKeyHex))
    if (!raw) return []
    const sealed = JSON.parse(raw)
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

export function saveSentMessage(key: KeyPair, record: PrivateMessageRecord, plaintext: string) {
  try {
    const prev = readSentMessages(key).filter((m) => m.record.messageId !== record.messageId)
    const entries = [...prev, { record, plaintext }].slice(-MAX_ENTRIES)
    const sealed = sealPrivateCollection(key.secretKey, key.publicKeyHex, 'outbox', {
      name: '',
      entries,
    })
    localStorage.setItem(storageKey(key.publicKeyHex), JSON.stringify(sealed))
  } catch {
    // A full or blocked localStorage must not fail an already-published message.
  }
}
