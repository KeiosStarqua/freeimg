// Ed25519 signatures, key helpers and private payload encryption for Freeimg.
import { ed25519, x25519 } from '@noble/curves/ed25519.js'
import { gcm } from '@noble/ciphers/aes.js'
import { hkdf } from '@noble/hashes/hkdf.js'
import { sha256 as nobleSha256 } from '@noble/hashes/sha2.js'
import { blake3 } from '@noble/hashes/blake3.js'
import { randomBytes } from '@noble/hashes/utils.js'
import { canonicalJson, withoutSignature } from './canonical.ts'
import { ProtocolError } from './errors.ts'

export const SIG_PREFIX = 'fimgur.sig.v1\n'
export const PREKEY_BUNDLE_SIG_DOMAIN = 'fimgur.prekey-bundle.v1'
export const PRIVATE_MESSAGE_V2_MAGIC = 'fimgur.privmsg.v2\n'
export const PREKEY_BUNDLE_MESSAGE_ID = 'prekey:bundle'
export const PREKEY_BUNDLE_SEGMENT = 'prekeys/1'

const textEnc = new TextEncoder()
const textDec = new TextDecoder('utf-8', { fatal: true })

export function bytesToHex(bytes: Uint8Array): string {
  let out = ''
  for (const b of bytes) out += b.toString(16).padStart(2, '0')
  return out
}

export function hexToBytes(hex: string): Uint8Array {
  if (typeof hex !== 'string' || hex.length % 2 || !/^[0-9a-f]*$/.test(hex))
    throw new ProtocolError('INVALID', 'Invalid lowercase hex')
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return out
}

export function b64uEncode(bytes: Uint8Array): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  let out = ''
  let i = 0
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2]
    out += alphabet[(n >> 18) & 63] + alphabet[(n >> 12) & 63] + alphabet[(n >> 6) & 63] + alphabet[n & 63]
  }
  const rem = bytes.length - i
  if (rem === 1) {
    const n = bytes[i] << 16
    out += alphabet[(n >> 18) & 63] + alphabet[(n >> 12) & 63]
  } else if (rem === 2) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8)
    out += alphabet[(n >> 18) & 63] + alphabet[(n >> 12) & 63] + alphabet[(n >> 6) & 63]
  }
  return out
}

export function b64uDecode(text: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  if (typeof text !== 'string' || !/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1)
    throw new ProtocolError('INVALID', 'Invalid base64url')
  const out: number[] = []
  let buffer = 0
  let bits = 0
  for (const ch of text) {
    const v = alphabet.indexOf(ch)
    if (v < 0) throw new ProtocolError('INVALID', 'Invalid base64url')
    buffer = (buffer << 6) | v
    bits += 6
    if (bits >= 8) {
      bits -= 8
      out.push((buffer >> bits) & 0xff)
    }
  }
  if (bits && (buffer & ((1 << bits) - 1)) !== 0) throw new ProtocolError('INVALID', 'Non-canonical base64url')
  return Uint8Array.from(out)
}

export function sha256Bytes(bytes: Uint8Array): Uint8Array {
  return nobleSha256(bytes)
}

export function sha256Hex(bytes: Uint8Array): string {
  return bytesToHex(sha256Bytes(bytes))
}

export function shardFor(material: string): string {
  return sha256Bytes(textEnc.encode(material))[0].toString(16).padStart(2, '0')
}

export function concatBytes(...parts: Uint8Array[]): Uint8Array {
  let total = 0
  for (const p of parts) total += p.length
  const out = new Uint8Array(total)
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

/** Derive the Freenet contract instance key: blake3(codeHash || params). */
export function deriveContractKey(params: Uint8Array, codeHash: Uint8Array): Uint8Array {
  return blake3(concatBytes(codeHash, params))
}

export interface KeyPair {
  secretKey: Uint8Array
  publicKey: Uint8Array
  publicKeyHex: string
}

export function generateKeyPair(): KeyPair {
  const kp = ed25519.keygen()
  return {
    secretKey: kp.secretKey,
    publicKey: kp.publicKey,
    publicKeyHex: bytesToHex(kp.publicKey),
  }
}

export function keyPairFromSeed(seed: Uint8Array): KeyPair {
  if (!(seed instanceof Uint8Array) || seed.length !== 32)
    throw new ProtocolError('INVALID', 'Ed25519 seed must be 32 bytes')
  const publicKey = ed25519.getPublicKey(seed)
  return { secretKey: seed, publicKey, publicKeyHex: bytesToHex(publicKey) }
}

export function signingMessage(domain: string, payload: unknown): Uint8Array {
  return concatBytes(
    textEnc.encode(SIG_PREFIX),
    textEnc.encode(domain),
    Uint8Array.of(10),
    textEnc.encode(canonicalJson(payload)),
  )
}

export function signPayload(secretKey: Uint8Array, domain: string, payload: unknown): string {
  return bytesToHex(ed25519.sign(signingMessage(domain, payload), secretKey))
}

export function verifyPayload(publicKeyHex: string, domain: string, payload: unknown, signatureHex: string): boolean {
  try {
    const pk = hexToBytes(publicKeyHex)
    if (pk.length !== 32 || signatureHex.length !== 128) return false
    const sig = hexToBytes(signatureHex)
    if (sig.length !== 64) return false
    return ed25519.verify(sig, signingMessage(domain, payload), pk)
  } catch {
    return false
  }
}

export function signState<T extends Record<string, unknown>>(
  stateWithoutSignature: T,
  secretKey: Uint8Array,
  domain: string,
): T & { signature: string } {
  const signature = signPayload(secretKey, domain, stateWithoutSignature)
  return { ...stateWithoutSignature, signature }
}

export function verifyStateSignature(
  state: Record<string, unknown>,
  publicKeyHex: string,
  domain: string,
): boolean {
  const sig = state.signature
  if (typeof sig !== 'string') return false
  try {
    return verifyPayload(publicKeyHex, domain, withoutSignature(state), sig)
  } catch {
    return false
  }
}

// ---- private collections + private inbox ----

const GCM_TAG = 16

function collectionKey(secretKey: Uint8Array): Uint8Array {
  const salt = sha256Bytes(textEnc.encode('fimgur.private-collection.salt.v1'))
  return hkdf(nobleSha256, secretKey, salt, textEnc.encode('Fimgur/v1/private-collection'), 32)
}

export interface EncryptedPayload {
  alg: 'aes-256-gcm'
  nonce: string
  ciphertext: string
}

export function sealPrivateCollection(
  secretKey: Uint8Array,
  owner: string,
  collectionId: string,
  payload: { name: string; description?: string; entries: unknown[] },
): EncryptedPayload {
  const nonce = randomBytes(12)
  const key = collectionKey(secretKey)
  const aad = textEnc.encode(`fimgur.collection.private.v1\n${owner}\n${collectionId}`)
  const plaintext = textEnc.encode(canonicalJson(payload))
  const ciphertext = gcm(key, nonce, aad).encrypt(plaintext)
  return { alg: 'aes-256-gcm', nonce: b64uEncode(nonce), ciphertext: b64uEncode(ciphertext) }
}

export function openPrivateCollection(
  secretKey: Uint8Array,
  owner: string,
  collectionId: string,
  encrypted: EncryptedPayload,
): { name: string; description?: string; entries: any[] } {
  if (!encrypted || encrypted.alg !== 'aes-256-gcm') throw new ProtocolError('UNSUPPORTED', 'Unsupported encryption')
  const nonce = b64uDecode(encrypted.nonce)
  if (nonce.length !== 12) throw new ProtocolError('INVALID', 'Invalid nonce')
  const key = collectionKey(secretKey)
  const aad = textEnc.encode(`fimgur.collection.private.v1\n${owner}\n${collectionId}`)
  try {
    const plaintext = gcm(key, nonce, aad).decrypt(b64uDecode(encrypted.ciphertext))
    return JSON.parse(textDec.decode(plaintext))
  } catch {
    throw new ProtocolError('INVALID', 'Cannot decrypt private collection')
  }
}

function x25519Shared(secretKey: Uint8Array, otherPublicKeyHex: string, ownPublicHex: string, otherPublic: Uint8Array, messageId: string): Uint8Array {
  const myPriv = ed25519.utils.toMontgomerySecret(secretKey)
  const theirPub = ed25519.utils.toMontgomery(otherPublic)
  const shared = x25519.getSharedSecret(myPriv, theirPub)
  // Bind both identities so a shared secret is only valid for this pair.
  const peers = [ownPublicHex, otherPublicKeyHex].sort()
  const salt = sha256Bytes(textEnc.encode(peers.join('|')))
  return hkdf(nobleSha256, shared, salt, textEnc.encode(`Fimgur/v1/private-message/${messageId}`), 32)
}

export function encryptPrivateMessage(
  senderSecretKey: Uint8Array,
  senderId: string,
  recipientId: string,
  messageId: string,
  plaintext: string,
): string {
  const nonce = randomBytes(12)
  const recipientPub = hexToBytes(recipientId)
  const key = x25519Shared(senderSecretKey, recipientId, senderId, recipientPub, messageId)
  const aad = textEnc.encode(`fimgur.private-message.v1\n${senderId}\n${recipientId}\n${messageId}`)
  const ct = gcm(key, nonce, aad).encrypt(textEnc.encode(plaintext))
  const combined = new Uint8Array(12 + ct.length)
  combined.set(nonce)
  combined.set(ct, 12)
  return b64uEncode(combined)
}

const V2_MAGIC_BYTES = textEnc.encode(PRIVATE_MESSAGE_V2_MAGIC)

export function decryptPrivateMessage(
  secretKey: Uint8Array,
  record: { senderId: string; recipientId: string; messageId: string; ciphertext: string },
  store?: PrekeyStore,
): string {
  if (isPrivateMessageV2(record.ciphertext)) {
    if (!store) throw new ProtocolError('INVALID', 'Cannot decrypt private message: missing prekey store')
    return decryptPrivateMessageV2WithStore(secretKey, record, store).plaintext
  }
  const ownPub = bytesToHex(ed25519.getPublicKey(secretKey))
  let otherId: string
  if (ownPub === record.recipientId) otherId = record.senderId
  else if (ownPub === record.senderId) otherId = record.recipientId
  else throw new ProtocolError('INVALID', 'Key does not belong to this conversation')
  const key = x25519Shared(secretKey, otherId, ownPub, hexToBytes(otherId), record.messageId)
  const combined = b64uDecode(record.ciphertext)
  if (combined.length < 12 + GCM_TAG) throw new ProtocolError('INVALID', 'Ciphertext too short')
  const nonce = combined.subarray(0, 12)
  const ct = combined.subarray(12)
  const aad = textEnc.encode(`fimgur.private-message.v1\n${record.senderId}\n${record.recipientId}\n${record.messageId}`)
  try {
    return textDec.decode(gcm(key, nonce, aad).decrypt(ct))
  } catch {
    throw new ProtocolError('INVALID', 'Cannot decrypt private message')
  }
}

export function decryptPrivateMessageWithStore(
  secretKey: Uint8Array,
  record: { senderId: string; recipientId: string; messageId: string; ciphertext: string },
  store: PrekeyStore,
): string {
  return decryptPrivateMessage(secretKey, record, store)
}

// ---- forward-secret private messages (v2) + prekey bundles ----

export interface PrekeyPublic {
  id: string
  pub: string
}

export interface PrekeyBundle {
  v: 1
  identity: string
  spk: PrekeyPublic
  otks: PrekeyPublic[]
  createdAt: number
  revision: number
  signature: string
}

export interface PrekeyStore {
  get(key: string): Uint8Array | undefined
  set(key: string, bytes: Uint8Array): void
  delete(key: string): void
}

export function prekeyStoreKey(id: string, kind: 'spk' | 'otk'): string {
  return `fimgur.prekey.v1:${id}:${kind}`
}

/** In-memory PrekeyStore for tests; snapshot/constructor round-trip via JSON. */
export class MemoryPrekeyStore implements PrekeyStore {
  private map = new Map<string, Uint8Array>()

  constructor(initial?: Record<string, string>) {
    if (initial) {
      for (const [key, value] of Object.entries(initial)) this.map.set(key, b64uDecode(value))
    }
  }

  get(key: string): Uint8Array | undefined {
    const value = this.map.get(key)
    return value ? new Uint8Array(value) : undefined
  }

  set(key: string, bytes: Uint8Array): void {
    this.map.set(key, new Uint8Array(bytes))
  }

  delete(key: string): void {
    this.map.delete(key)
  }

  snapshot(): Record<string, string> {
    const out: Record<string, string> = {}
    for (const [key, value] of this.map) out[key] = b64uEncode(value)
    return out
  }
}

function isPrekeyId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_.:-]{1,64}$/.test(value)
}

function isHexPubKey(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{64}$/.test(value)
}

function isX25519Pub(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]+$/.test(value)) return false
  try {
    return b64uDecode(value).length === 32
  } catch {
    return false
  }
}

function validatePrekeyPublic(value: unknown, what: string): PrekeyPublic {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new ProtocolError('INVALID', `Invalid prekey ${what}`)
  const o = value as Record<string, unknown>
  const keys = Object.keys(o)
  if (keys.some((k) => k !== 'id' && k !== 'pub') || !('id' in o) || !('pub' in o))
    throw new ProtocolError('INVALID', `Invalid prekey ${what}`)
  if (!isPrekeyId(o.id) || !isX25519Pub(o.pub)) throw new ProtocolError('INVALID', `Invalid prekey ${what}`)
  return { id: o.id, pub: o.pub }
}

export function validatePrekeyBundle(value: unknown): PrekeyBundle {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new ProtocolError('INVALID', 'Invalid prekey bundle')
  const o = value as Record<string, unknown>
  const required = ['v', 'identity', 'spk', 'otks', 'createdAt', 'revision', 'signature']
  for (const k of Object.keys(o)) if (!required.includes(k)) throw new ProtocolError('INVALID', `Unexpected prekey bundle field ${k}`)
  for (const k of required) if (!(k in o)) throw new ProtocolError('INVALID', `Missing prekey bundle field ${k}`)
  if (o.v !== 1) throw new ProtocolError('INVALID', 'Unsupported prekey bundle version')
  if (!isHexPubKey(o.identity)) throw new ProtocolError('INVALID', 'Invalid prekey bundle identity')
  const spk = validatePrekeyPublic(o.spk, 'spk')
  if (!Array.isArray(o.otks) || o.otks.length > 64) throw new ProtocolError('INVALID', 'Invalid prekey bundle otks')
  const seen = new Set<string>([spk.id])
  const otks = o.otks.map((item) => {
    const otk = validatePrekeyPublic(item, 'otk')
    if (seen.has(otk.id)) throw new ProtocolError('INVALID', 'Duplicate prekey id')
    seen.add(otk.id)
    return otk
  })
  if (typeof o.createdAt !== 'number' || !Number.isSafeInteger(o.createdAt) || o.createdAt < 0)
    throw new ProtocolError('INVALID', 'Invalid prekey bundle createdAt')
  if (typeof o.revision !== 'number' || !Number.isSafeInteger(o.revision) || o.revision < 1)
    throw new ProtocolError('INVALID', 'Invalid prekey bundle revision')
  if (typeof o.signature !== 'string' || o.signature.length !== 128 || !/^[0-9a-f]+$/.test(o.signature))
    throw new ProtocolError('INVALID', 'Invalid prekey bundle signature encoding')
  if (!verifyPayload(o.identity, PREKEY_BUNDLE_SIG_DOMAIN, withoutSignature(o), o.signature))
    throw new ProtocolError('INVALID', 'Invalid prekey bundle signature')
  return {
    v: 1,
    identity: o.identity,
    spk,
    otks,
    createdAt: o.createdAt,
    revision: o.revision,
    signature: o.signature,
  }
}

export function signPrekeyBundle(
  key: { secretKey: Uint8Array; publicKeyHex: string },
  input: { spk: PrekeyPublic; otks: PrekeyPublic[]; createdAt: number; revision: number },
): PrekeyBundle {
  const unsigned = {
    v: 1 as const,
    identity: key.publicKeyHex,
    spk: { id: input.spk.id, pub: input.spk.pub },
    otks: input.otks.map((o) => ({ id: o.id, pub: o.pub })),
    createdAt: input.createdAt,
    revision: input.revision,
  }
  const signature = signPayload(key.secretKey, PREKEY_BUNDLE_SIG_DOMAIN, unsigned)
  return validatePrekeyBundle({ ...unsigned, signature })
}

export function encodePrekeyBundle(bundle: PrekeyBundle): string {
  return b64uEncode(textEnc.encode(canonicalJson(validatePrekeyBundle(bundle))))
}

export function decodePrekeyBundle(ciphertext: string): PrekeyBundle {
  let value: unknown
  try {
    value = JSON.parse(textDec.decode(b64uDecode(ciphertext)))
  } catch {
    throw new ProtocolError('INVALID', 'Invalid prekey bundle encoding')
  }
  return validatePrekeyBundle(value)
}

export function generatePrekeyPair(store: PrekeyStore, kind: 'spk' | 'otk'): PrekeyPublic {
  const priv = x25519.utils.randomSecretKey()
  const pub = b64uEncode(x25519.getPublicKey(priv))
  let id = b64uEncode(randomBytes(8))
  while (store.get(prekeyStoreKey(id, kind)) || store.get(prekeyStoreKey(id, kind === 'spk' ? 'otk' : 'spk'))) {
    id = b64uEncode(randomBytes(8))
  }
  store.set(prekeyStoreKey(id, kind), priv)
  return { id, pub }
}

interface PrivateMessageV2Envelope {
  v: 2
  spkId: string
  otkId?: string
  epk: string
  nonce: string
  ct: string
}

function derivePrivateMessageV2Key(
  senderId: string,
  recipientId: string,
  messageId: string,
  spkId: string,
  otkId: string | undefined,
  dhs: Uint8Array[],
): Uint8Array {
  const peers = [senderId, recipientId].sort()
  const salt = sha256Bytes(textEnc.encode(`${peers[0]}|${peers[1]}|${spkId}|${otkId ?? ''}`))
  return hkdf(
    nobleSha256,
    concatBytes(...dhs),
    salt,
    textEnc.encode(`Fimgur/v2/private-message/${messageId}`),
    32,
  )
}

function privateMessageV2Aad(
  senderId: string,
  recipientId: string,
  messageId: string,
  spkId: string,
  otkId: string | undefined,
  epk: string,
): Uint8Array {
  return textEnc.encode(
    `fimgur.private-message.v2\n${senderId}\n${recipientId}\n${messageId}\n${spkId}\n${otkId ?? ''}\n${epk}`,
  )
}

export function encryptPrivateMessageV2(
  senderSecretKey: Uint8Array,
  senderId: string,
  recipientId: string,
  messageId: string,
  plaintext: string,
  bundle: PrekeyBundle,
): string {
  const valid = validatePrekeyBundle(bundle)
  if (valid.identity !== recipientId) throw new ProtocolError('INVALID', 'Prekey bundle identity mismatch')
  const spkPub = b64uDecode(valid.spk.pub)
  // Spread messages across the recipient's one-time prekeys instead of always
  // reusing the first so concurrent sends do not collide on one key.
  const otk =
    valid.otks.length > 0
      ? valid.otks[sha256Bytes(textEnc.encode(`otk:${senderId}:${messageId}`))[0] % valid.otks.length]
      : undefined
  const otkPub = otk ? b64uDecode(otk.pub) : undefined
  const ephemeralPriv = x25519.utils.randomSecretKey()
  const ephemeralPub = x25519.getPublicKey(ephemeralPriv)
  const senderStaticPriv = ed25519.utils.toMontgomerySecret(senderSecretKey)
  const dhs = [x25519.getSharedSecret(ephemeralPriv, spkPub)]
  if (otkPub) dhs.push(x25519.getSharedSecret(ephemeralPriv, otkPub))
  dhs.push(x25519.getSharedSecret(senderStaticPriv, spkPub))
  const spkId = valid.spk.id
  const otkId = otk?.id
  const key = derivePrivateMessageV2Key(senderId, recipientId, messageId, spkId, otkId, dhs)
  const nonce = randomBytes(12)
  const epk = b64uEncode(ephemeralPub)
  const aad = privateMessageV2Aad(senderId, recipientId, messageId, spkId, otkId, epk)
  const ct = gcm(key, nonce, aad).encrypt(textEnc.encode(plaintext))
  const envelope: PrivateMessageV2Envelope = {
    v: 2,
    spkId,
    ...(otkId ? { otkId } : {}),
    epk,
    nonce: b64uEncode(nonce),
    ct: b64uEncode(ct),
  }
  return b64uEncode(concatBytes(V2_MAGIC_BYTES, textEnc.encode(JSON.stringify(envelope))))
}

export function isPrivateMessageV2(ciphertext: string): boolean {
  try {
    const raw = b64uDecode(ciphertext)
    if (raw.length < V2_MAGIC_BYTES.length) return false
    for (let i = 0; i < V2_MAGIC_BYTES.length; i++) if (raw[i] !== V2_MAGIC_BYTES[i]) return false
    return true
  } catch {
    return false
  }
}

function parsePrivateMessageV2(ciphertext: string): PrivateMessageV2Envelope {
  const raw = b64uDecode(ciphertext)
  if (!isPrivateMessageV2(ciphertext)) throw new ProtocolError('INVALID', 'Invalid v2 private message magic')
  let parsed: unknown
  try {
    parsed = JSON.parse(textDec.decode(raw.subarray(V2_MAGIC_BYTES.length)))
  } catch {
    throw new ProtocolError('INVALID', 'Invalid v2 private message envelope')
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
    throw new ProtocolError('INVALID', 'Invalid v2 private message envelope')
  const o = parsed as Record<string, unknown>
  const required = ['v', 'spkId', 'epk', 'nonce', 'ct']
  const allowed = [...required, 'otkId']
  for (const k of Object.keys(o)) if (!allowed.includes(k)) throw new ProtocolError('INVALID', 'Invalid v2 private message envelope')
  for (const k of required) if (!(k in o)) throw new ProtocolError('INVALID', 'Invalid v2 private message envelope')
  if (o.v !== 2) throw new ProtocolError('INVALID', 'Unsupported private message version')
  if (!isPrekeyId(o.spkId)) throw new ProtocolError('INVALID', 'Invalid v2 private message prekey id')
  if ('otkId' in o && !isPrekeyId(o.otkId))
    throw new ProtocolError('INVALID', 'Invalid v2 private message prekey id')
  if (!isX25519Pub(o.epk)) throw new ProtocolError('INVALID', 'Invalid v2 private message epk')
  if (typeof o.nonce !== 'string' || b64uDecode(o.nonce).length !== 12)
    throw new ProtocolError('INVALID', 'Invalid v2 private message nonce')
  if (typeof o.ct !== 'string' || b64uDecode(o.ct).length < GCM_TAG)
    throw new ProtocolError('INVALID', 'Invalid v2 private message ciphertext')
  return {
    v: 2,
    spkId: o.spkId,
    ...('otkId' in o ? { otkId: o.otkId as string } : {}),
    epk: o.epk,
    nonce: o.nonce,
    ct: o.ct,
  }
}

export function decryptPrivateMessageV2WithStore(
  secretKey: Uint8Array,
  record: { senderId: string; recipientId: string; messageId: string; ciphertext: string },
  store: PrekeyStore,
  opts: { consume?: boolean } = {},
): { plaintext: string; consumedOtkId?: string } {
  const env = parsePrivateMessageV2(record.ciphertext)
  const ownPub = bytesToHex(ed25519.getPublicKey(secretKey))
  if (ownPub !== record.recipientId)
    throw new ProtocolError('INVALID', 'Key does not belong to this conversation')
  const spkPriv = store.get(prekeyStoreKey(env.spkId, 'spk'))
  if (!spkPriv || spkPriv.length !== 32)
    throw new ProtocolError('INVALID', 'Cannot decrypt private message: missing prekey')
  let otkPriv: Uint8Array | undefined
  if (env.otkId !== undefined) {
    otkPriv = store.get(prekeyStoreKey(env.otkId, 'otk'))
    if (!otkPriv || otkPriv.length !== 32)
      throw new ProtocolError('INVALID', 'Cannot decrypt private message: missing prekey')
  }
  const epk = b64uDecode(env.epk)
  const dhs = [x25519.getSharedSecret(spkPriv, epk)]
  if (otkPriv) dhs.push(x25519.getSharedSecret(otkPriv, epk))
  const senderStaticPub = ed25519.utils.toMontgomery(hexToBytes(record.senderId))
  dhs.push(x25519.getSharedSecret(spkPriv, senderStaticPub))
  const key = derivePrivateMessageV2Key(
    record.senderId,
    record.recipientId,
    record.messageId,
    env.spkId,
    env.otkId,
    dhs,
  )
  const aad = privateMessageV2Aad(
    record.senderId,
    record.recipientId,
    record.messageId,
    env.spkId,
    env.otkId,
    env.epk,
  )
  let plaintext: string
  try {
    plaintext = textDec.decode(gcm(key, b64uDecode(env.nonce), aad).decrypt(b64uDecode(env.ct)))
  } catch {
    throw new ProtocolError('INVALID', 'Cannot decrypt private message')
  }
  if (env.otkId !== undefined) {
    if (opts.consume !== false) store.delete(prekeyStoreKey(env.otkId, 'otk'))
    return { plaintext, consumedOtkId: env.otkId }
  }
  return { plaintext }
}

export { randomBytes }
