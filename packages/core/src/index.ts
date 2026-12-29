// Shared Fimgur flow: public FreeMedia uploads and shareable reference links.
import {
  encodeReference,
  decodeReference,
  b64uEncode,
  b64uDecode,
  MediaError,
} from '@fimgur/media'

export const FIMGUR_CONTEXT = Object.freeze({
  conversationId: 'fimgur',
  authorId: 'fimgur',
  epoch: 0,
})

export const DEFAULT_BASE_URL = 'http://127.0.0.1:8789'

const textDec = new TextDecoder('utf-8', { fatal: true })
const textEnc = new TextEncoder()

/** Encode a public FreeMedia reference record into a URL-fragment-safe token. */
export function encodeShareToken(reference: Record<string, unknown>): string {
  const desc = decodeReference(reference)
  if (desc.mode !== 'public') throw new MediaError('INVALID', 'Fimgur only shares public images')
  return b64uEncode(textEnc.encode(JSON.stringify(reference)))
}

/** Decode and validate a share token into a public FreeMedia reference record. */
export function decodeShareToken(token: string): Record<string, unknown> {
  let parsed: unknown
  try {
    parsed = JSON.parse(textDec.decode(b64uDecode(token)))
  } catch {
    throw new MediaError('INVALID', 'Invalid Fimgur share token')
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
    throw new MediaError('INVALID', 'Invalid Fimgur share token')
  const desc = decodeReference(parsed)
  if (desc.mode !== 'public') throw new MediaError('INVALID', 'Fimgur only shares public images')
  return parsed as Record<string, unknown>
}

/** Build a shareable Freenet-website URL whose fragment carries the reference. */
export function shareUrl(reference: Record<string, unknown>, base = DEFAULT_BASE_URL): string {
  return base.replace(/\/+$/, '') + '/#i=' + encodeShareToken(reference)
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
  { onProgress, signal }: { onProgress?: (event: any) => void; signal?: AbortSignal } = {},
) {
  const job = await fm.prepare(image, { mode: 'public', ...FIMGUR_CONTEXT })
  const reference = await fm.upload(job.jobId, { onProgress, signal })
  return {
    jobId: job.jobId,
    mediaId: job.mediaId,
    reference,
    shareToken: encodeShareToken(reference),
  }
}

export { encodeReference, decodeReference }
