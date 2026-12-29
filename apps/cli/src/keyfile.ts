import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import {
  b64uDecode,
  bytesToHex,
  generateKeyPair,
  hexToBytes,
  keyPairFromSeed,
  type KeyPair,
} from '@fimgur/protocol'

const HEX64 = /^[0-9a-fA-F]{64}$/

export function defaultKeyFile(): string {
  return process.env.FIMGUR_KEY_FILE || join(homedir(), '.config', 'fimgur', 'identity.json')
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

export async function saveKeyFile(path: string, seed: Uint8Array): Promise<void> {
  const file = resolve(path)
  await mkdir(dirname(file), { recursive: true, mode: 0o700 })
  await writeFile(file, JSON.stringify({ v: 1, seed: bytesToHex(seed) }) + '\n', { mode: 0o600 })
  try {
    await chmod(file, 0o600)
  } catch {}
}

export async function loadKeyFile(path: string): Promise<KeyPair> {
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
  if (!parsed || parsed.v !== 1 || typeof parsed.seed !== 'string')
    throw new Error(`Invalid key file: ${file}`)
  return keyPairFromSeed(parseSeedInput(parsed.seed))
}

export function keyPairFromSeedHex(seedHex: string): KeyPair {
  return keyPairFromSeed(parseSeedInput(seedHex))
}
