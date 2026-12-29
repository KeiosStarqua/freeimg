import test from 'node:test'
import assert from 'node:assert/strict'
import { keyPairFromSeed, sha256Bytes } from '../packages/protocol/src/index.ts'
import { readSentMessages, saveSentMessage } from '../apps/web/src/features/social/outbox.ts'

const key = keyPairFromSeed(sha256Bytes(new TextEncoder().encode('outbox-test')))

const storage = new Map<string, string>()
globalThis.localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k),
  clear: () => storage.clear(),
  key: (i: number) => [...storage.keys()][i] ?? null,
  get length() {
    return storage.size
  },
} as Storage

test('sent-message outbox roundtrips sealed and keeps plaintext out of storage', () => {
  storage.clear()
  const record = {
    messageId: 'm1',
    senderId: key.publicKeyHex,
    recipientId: 'b'.repeat(64),
    ciphertext: 'ciphertext-value',
    createdAt: 1,
    revision: 1,
    signature: 'a'.repeat(128),
  }
  saveSentMessage(key, record, 'secret hello')
  const raw = [...storage.values()].join('')
  assert.ok(!raw.includes('secret hello'))
  assert.ok(!raw.includes('ciphertext-value'))
  const items = readSentMessages(key)
  assert.equal(items.length, 1)
  assert.equal(items[0].plaintext, 'secret hello')
  assert.equal(items[0].record.messageId, 'm1')

  // Updating the same messageId replaces rather than duplicates.
  saveSentMessage(key, { ...record, ciphertext: 'new-cipher' }, 'edited')
  const next = readSentMessages(key)
  assert.equal(next.length, 1)
  assert.equal(next[0].plaintext, 'edited')
})

test('outbox is unreadable with another identity key and ignores tampering', () => {
  storage.clear()
  const record = {
    messageId: 'm2',
    senderId: key.publicKeyHex,
    recipientId: 'b'.repeat(64),
    ciphertext: 'c',
    createdAt: 2,
    revision: 1,
    signature: 'a'.repeat(128),
  }
  saveSentMessage(key, record, 'hello')
  const other = keyPairFromSeed(sha256Bytes(new TextEncoder().encode('other-outbox')))
  assert.deepEqual(readSentMessages(other), [])
  storage.set([...storage.keys()][0], '{broken')
  assert.deepEqual(readSentMessages(key), [])
})
