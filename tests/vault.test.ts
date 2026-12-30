import test from 'node:test'
import assert from 'node:assert/strict'
import {
  decryptVault,
  encryptVault,
  encryptVaultV2,
  parseSeedInput,
  seedToRecovery,
  type VaultPayload,
} from '../apps/web/src/features/social/vault-crypto.ts'
import { b64uEncode, randomBytes } from '../packages/protocol/src/index.ts'

const sample = (): VaultPayload => ({
  v: 1,
  seed: b64uEncode(randomBytes(32)),
  devices: [{ seed: b64uEncode(randomBytes(32)), pub: 'a'.repeat(64) }],
  createdAt: 1_700_000_000_000,
})

test('vault envelope roundtrips, hides the seed and fits the delegate slot', async () => {
  const payload = sample()
  const pass = 'correct horse battery staple'
  const blob = await encryptVault(payload, pass)
  assert.match(blob, /^[A-Za-z0-9_-]+$/)
  assert.ok(blob.length <= 12000)
  assert.ok(!blob.includes(payload.seed))
  assert.deepEqual(await decryptVault(blob, pass), payload)
})

test('vault rejects wrong passphrase and tampering', async () => {
  const payload = sample()
  const blob = await encryptVault(payload, 'passphrase-one')
  await assert.rejects(() => decryptVault(blob, 'passphrase-two'), /Wrong passphrase or corrupted vault/)
  const raw = JSON.parse(Buffer.from(blob, 'base64url').toString('utf8'))
  raw.cipher.ciphertext = (raw.cipher.ciphertext[0] === 'A' ? 'B' : 'A') + raw.cipher.ciphertext.slice(1)
  const tampered = Buffer.from(JSON.stringify(raw)).toString('base64url')
  await assert.rejects(() => decryptVault(tampered, 'passphrase-one'), /Wrong passphrase or corrupted vault/)
  await assert.rejects(() => encryptVault(payload, 'short'), /at least 8 characters/)
})

test('v2 vault unlocks with the device secret, recovery key, or legacy passphrase', async () => {
  const payload = sample()
  const recovery = payload.seed
  const device = b64uEncode(randomBytes(32))
  const legacy = 'old vault passphrase'
  const blob = await encryptVaultV2(payload, recovery, device, [legacy])
  assert.match(blob, /^[A-Za-z0-9_-]+$/)
  assert.ok(blob.length <= 12000)
  assert.ok(!blob.includes(payload.seed))
  assert.ok(!blob.includes(device))
  assert.deepEqual(await decryptVault(blob, device), payload)
  assert.deepEqual(await decryptVault(blob, recovery), payload)
  assert.deepEqual(await decryptVault(blob, legacy), payload)
  await assert.rejects(
    () => decryptVault(blob, b64uEncode(randomBytes(32))),
    /Wrong passphrase or corrupted vault/,
  )
  const raw = JSON.parse(Buffer.from(blob, 'base64url').toString('utf8'))
  assert.equal(raw.v, 2)
  raw.cipher.ciphertext = (raw.cipher.ciphertext[0] === 'A' ? 'B' : 'A') + raw.cipher.ciphertext.slice(1)
  const tampered = Buffer.from(JSON.stringify(raw)).toString('base64url')
  await assert.rejects(() => decryptVault(tampered, device), /Wrong passphrase or corrupted vault/)
})

test('recovery keys accept hex and base64url and reject invalid input', () => {
  const seed = randomBytes(32)
  const hex = seedToRecovery(seed)
  assert.match(hex, /^[0-9a-f]{64}$/)
  assert.deepEqual(parseSeedInput(hex), seed)
  assert.deepEqual(parseSeedInput(hex.toUpperCase()), seed)
  assert.deepEqual(parseSeedInput(b64uEncode(seed)), seed)
  assert.deepEqual(parseSeedInput(hex.match(/.{1,8}/g)!.join(' ')), seed)
  assert.throws(() => parseSeedInput(''), /Enter your recovery key/)
  assert.throws(() => parseSeedInput('ab'.repeat(31)), /Recovery key/)
  assert.throws(() => parseSeedInput('not-a-valid-seed'), /Recovery key/)
})
