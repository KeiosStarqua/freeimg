import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import {
  b64uDecode,
  b64uEncode,
  bytesToHex,
  generateKeyPair,
  hexToBytes,
  keyPairFromSeed,
  type KeyPair,
} from '@freeimg/protocol'
import { decryptVault, encryptVault, type VaultDeviceKey, type VaultPayload } from './vault.ts'

const HEX64 = /^[0-9a-fA-F]{64}$/

export function defaultKeyFile(): string {
  return process.env.FREEIMG_KEY_FILE || join(homedir(), '.config', 'freeimg', 'identity.json')
}

export function parseSeedInput(input: string): Uint8Array {
  const text = String(input || '').trim()
  if (HEX64.test(text)) return hexToBytes(text.toLowerCase())
  if (/^[A-Za-z0-9_-]{43}$/.test(text)) {
    const bytes = b64uDecode(text)
    if (bytes.length === 32) return bytes
  }
  throw new Error('Invalid recovery seed: expected 64 hex characters or 43 base64url characters')
}

export function generateIdentityKey(): KeyPair {
  return generateKeyPair()
}

export async function saveKeyFile(path: string, seed: Uint8Array, options: { passphrase?: string; devices?: VaultDeviceKey[] } = {}): Promise<void> {
  const file = resolve(path)
  await mkdir(dirname(file), { recursive: true, mode: 0o700 })
  let content: string
  if (options.passphrase) {
    const payload: VaultPayload = {
      v: 1,
      seed: b64uEncode(seed),
      devices: options.devices ?? [],
      createdAt: Date.now(),
    }
    content = JSON.stringify({ v: 2, vault: encryptVault(payload, options.passphrase) }) + '\n'
  } else {
    const body: Record<string, unknown> = { v: 1, seed: bytesToHex(seed) }
    if (options.devices?.length) body.devices = options.devices
    content = JSON.stringify(body) + '\n'
  }
  await writeFile(file, content, { mode: 0o600 })
  try {
    await chmod(file, 0o600)
  } catch {}
}

export interface KeyFileData {
  key: KeyPair
  seed: Uint8Array
  devices: VaultDeviceKey[]
  format: 'v1' | 'v2'
  passphrase?: string
}

export async function loadKeyFileData(path: string, passphrase?: string): Promise<KeyFileData> {
  const file = resolve(path)
  let raw: string
  try {
    raw = await readFile(file, 'utf8')
  } catch {
    throw new Error(`Key file not found: ${file} (run "identity new")`)
  }
  let parsed: any
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error(`Invalid key file: ${file}`)
  }
  if (parsed && parsed.v === 2 && typeof parsed.vault === 'string') {
    if (!passphrase) throw new Error('This identity vault is encrypted; provide --passphrase or FREEIMG_VAULT_PASSPHRASE')
    const payload = decryptVault(parsed.vault, passphrase)
    const seed = parseSeedInput(payload.seed)
    return {
      key: keyPairFromSeed(seed),
      seed,
      devices: Array.isArray(payload.devices) ? payload.devices : [],
      format: 'v2',
      passphrase,
    }
  }
  if (!parsed || parsed.v !== 1 || typeof parsed.seed !== 'string')
    throw new Error(`Invalid key file: ${file}`)
  const seed = parseSeedInput(parsed.seed)
  const devices = Array.isArray(parsed.devices) ? parsed.devices : []
  return { key: keyPairFromSeed(seed), seed, devices, format: 'v1' }
}

export async function saveKeyFileData(path: string, data: KeyFileData): Promise<void> {
  if (data.format === 'v2') {
    if (!data.passphrase) throw new Error('Encrypted vault requires a passphrase to save')
    const payload: VaultPayload = {
      v: 1,
      seed: b64uEncode(data.seed),
      devices: data.devices,
      createdAt: Date.now(),
    }
    const file = resolve(path)
    await mkdir(dirname(file), { recursive: true, mode: 0o700 })
    await writeFile(file, JSON.stringify({ v: 2, vault: encryptVault(payload, data.passphrase) }) + '\n', { mode: 0o600 })
    try {
      await chmod(file, 0o600)
    } catch {}
    return
  }
  await saveKeyFile(path, data.seed, { devices: data.devices })
}

export async function loadKeyFile(path: string, passphrase?: string): Promise<KeyPair> {
  return (await loadKeyFileData(path, passphrase)).key
}

export function keyPairFromSeedHex(seedHex: string): KeyPair {
  return keyPairFromSeed(parseSeedInput(seedHex))
}
