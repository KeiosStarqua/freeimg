// Shared Freeimg flow: public FreeMedia uploads and shareable reference links.
import {
  encodeReference,
  decodeReference,
  b64uEncode,
  b64uDecode,
  MediaError,
} from '@freeimg/media'

export interface MediaContext {
  conversationId: string
  authorId: string
  epoch: number
}

export const FREEIMG_CONTEXT: Readonly<MediaContext> = Object.freeze({
  conversationId: 'fimgur',
  authorId: 'fimgur',
  epoch: 0,
})

export const DEFAULT_BASE_URL = 'http://127.0.0.1:8789'

/** Media context bound to a social identity while legacy uploads keep FREEIMG_CONTEXT. */
export function socialMediaContext(authorId: string, conversationId = 'fimgur', epoch = 0): MediaContext {
  return { conversationId, authorId, epoch }
}

const HEX64 = /^[0-9a-f]{64}$/
const TOKEN = /^[A-Za-z0-9_.:-]{1,64}$/
const TAG_RE = /^[a-z0-9_-]{1,32}$/

function assertHex64(value: string, name: string) {
  if (!HEX64.test(value)) throw new MediaError('INVALID', 'Invalid ' + name)
}
function assertToken(value: string, name: string, max = 64) {
  if (!TOKEN.test(value) || value.length > max) throw new MediaError('INVALID', 'Invalid ' + name)
}
function splitComposite(ref: string): [string, string] {
  const authorId = ref.slice(0, 64)
  if (ref.length < 66 || ref[64] !== ':') throw new MediaError('INVALID', 'Invalid composite id')
  assertHex64(authorId, 'owner id')
  const localId = ref.slice(65)
  assertToken(localId, 'local id')
  return [authorId, localId]
}

export type FreeimgRoute =
  | { name: 'media'; token: string }
  | { name: 'post'; authorId: string; postId: string }
  | { name: 'identity'; identityId: string }
  | { name: 'tag'; tag: string }
  | { name: 'collection'; owner: string; collectionId: string }
  | { name: 'search'; query: string }
  | { name: 'following' }
  | { name: 'trending' }

/** Canonical composite refs used in stable URLs. */
export const postRef = (authorId: string, postId: string) => {
  assertHex64(authorId, 'author id')
  assertToken(postId, 'post id')
  return `${authorId}:${postId}`
}
export const collectionRef = (owner: string, collectionId: string) => {
  assertHex64(owner, 'owner id')
  assertToken(collectionId, 'collection id')
  return `${owner}:${collectionId}`
}

function routeFragment(route: FreeimgRoute): string {
  switch (route.name) {
    case 'media':
      return '#/i/' + encodeURIComponent(route.token)
    case 'post':
      return '#/p/' + postRef(route.authorId, route.postId)
    case 'identity':
      assertHex64(route.identityId, 'identity id')
      return '#/u/' + route.identityId
    case 'tag':
      if (!TAG_RE.test(route.tag)) throw new MediaError('INVALID', 'Invalid tag')
      return '#/tag/' + route.tag
    case 'collection':
      return '#/c/' + collectionRef(route.owner, route.collectionId)
    case 'search':
      return '#/search?q=' + encodeURIComponent(route.query)
    case 'following':
      return '#/following'
    case 'trending':
      return '#/trending'
  }
}

/** Build a stable Freeimg URL for a social route. */
export function stableUrl(route: FreeimgRoute, base = DEFAULT_BASE_URL): string {
  return base.replace(/\/+$/, '') + '/' + routeFragment(route)
}

/** Parse a stable social route or legacy `#i=<token>` share link. */
export function parseFreeimgRoute(input: string): FreeimgRoute | null {
  const text = String(input || '').trim()
  const hashAt = text.indexOf('#')
  let hash = hashAt >= 0 ? text.slice(hashAt + 1) : text
  if (!hash) return null
  if (hash.startsWith('i=')) return { name: 'media', token: decodeLegacyShareToken(hash.slice(2)) }
  if (!hash.startsWith('/')) return null
  hash = hash.slice(1)
  const qAt = hash.indexOf('?')
  const path = qAt >= 0 ? hash.slice(0, qAt) : hash
  const query = qAt >= 0 ? hash.slice(qAt + 1) : ''
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent)
  if (parts[0] === 'p' && parts.length === 2) {
    const [authorId, postId] = splitComposite(parts[1])
    return { name: 'post', authorId, postId }
  }
  if (parts[0] === 'i' && parts.length === 2) {
    decodeLegacyShareToken(parts[1])
    return { name: 'media', token: parts[1] }
  }
  if (parts[0] === 'u' && parts.length === 2) {
    assertHex64(parts[1], 'identity id')
    return { name: 'identity', identityId: parts[1] }
  }
  if (parts[0] === 'tag' && parts.length === 2) {
    if (!TAG_RE.test(parts[1])) throw new MediaError('INVALID', 'Invalid tag')
    return { name: 'tag', tag: parts[1] }
  }
  if (parts[0] === 'c' && parts.length === 2) {
    const [owner, collectionId] = splitComposite(parts[1])
    return { name: 'collection', owner, collectionId }
  }
  if (parts[0] === 'search' && parts.length === 1) {
    const q = new URLSearchParams(query).get('q') ?? ''
    return { name: 'search', query: q }
  }
  if (parts[0] === 'following' && parts.length === 1) return { name: 'following' }
  if (parts[0] === 'trending' && parts.length === 1) return { name: 'trending' }
  return null
}

const textDec = new TextDecoder('utf-8', { fatal: true })
const textEnc = new TextEncoder()

const IMAGE_ID_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
const IMAGE_ID_LENGTH = 7
const IMAGE_ID_RE = /^[0-9A-Za-z]{7}$/

/** Imgur-style 7-character image ID, stable for legacy post/media IDs. */
export function imageId(seed: string): string {
  const text = String(seed || '')
  if (IMAGE_ID_RE.test(text)) return text
  let hash = 0xcbf29ce484222325n
  for (let i = 0; i < text.length; i++) {
    hash ^= BigInt(text.charCodeAt(i))
    hash = (hash * 0x100000001b3n) & 0xffffffffffffffffn
  }
  let out = ''
  for (let i = 0; i < IMAGE_ID_LENGTH; i++) {
    out += IMAGE_ID_ALPHABET[Number(hash % 62n)]
    hash /= 62n
  }
  return out
}

/** Fresh random Imgur-style image ID for new posts. */
export function randomImageId(): string {
  const bytes = new Uint8Array(8)
  crypto.getRandomValues(bytes)
  let value = 0n
  for (const byte of bytes) value = (value << 8n) | BigInt(byte)
  value %= 62n ** BigInt(IMAGE_ID_LENGTH)
  let out = ''
  for (let i = 0; i < IMAGE_ID_LENGTH; i++) {
    out += IMAGE_ID_ALPHABET[Number(value % 62n)]
    value /= 62n
  }
  return out
}

/** Encode a public FreeMedia reference record into a URL-fragment-safe token. */
export function encodeShareToken(reference: Record<string, unknown>): string {
  const desc = decodeReference(reference)
  if (desc.mode !== 'public') throw new MediaError('INVALID', 'Freeimg only shares public images')
  return b64uEncode(textEnc.encode(JSON.stringify(reference)))
}

/** Decode and validate a share token into a public FreeMedia reference record. */
export function decodeShareToken(token: string): Record<string, unknown> {
  let parsed: unknown
  try {
    parsed = JSON.parse(textDec.decode(b64uDecode(token)))
  } catch {
    throw new MediaError('INVALID', 'Invalid Freeimg share token')
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
    throw new MediaError('INVALID', 'Invalid Freeimg share token')
  const desc = decodeReference(parsed)
  if (desc.mode !== 'public') throw new MediaError('INVALID', 'Freeimg only shares public images')
  return parsed as Record<string, unknown>
}

/** Build a shareable Freenet-website URL whose fragment carries the reference. */
export function shareUrl(reference: Record<string, unknown>, base = DEFAULT_BASE_URL): string {
  return base.replace(/\/+$/, '') + '/#i=' + encodeShareToken(reference)
}

function decodeLegacyShareToken(token: string): string {
  const ref = decodeShareToken(token)
  void ref
  return token
}

/** Accept a full URL, a `#i=...` fragment, or a raw token. */
export function parseShareInput(input: string): Record<string, unknown> {
  let text = String(input || '').trim()
  const hash = text.indexOf('#')
  if (hash >= 0) text = text.slice(hash + 1)
  if (text.startsWith('i=')) text = text.slice(2)
  return decodeShareToken(text)
}

/** One image upload flow: prepare -> upload all public FreeMedia objects -> reference. */
export async function uploadPublicImage(
  fm: any,
  image: {
    name: string
    mime: string
    bytes: Uint8Array
    width?: number | null
    height?: number | null
    thumbnail?: { bytes: Uint8Array; mime: string; width: number; height: number }
  },
  {
    onProgress,
    signal,
    context = FREEIMG_CONTEXT,
  }: { onProgress?: (event: any) => void; signal?: AbortSignal; context?: MediaContext } = {},
) {
  const job = await fm.prepare(image, { mode: 'public', ...context })
  // Freeimg upload waits only for node PUT acks, matching River: contracts
  // propagate on PUT and readers fetch them on demand; no readback GET here.
  const reference = await fm.upload(job.jobId, { onProgress, signal })
  return {
    jobId: job.jobId,
    mediaId: job.mediaId,
    reference,
    shareToken: encodeShareToken(reference),
  }
}

export { encodeReference, decodeReference }
