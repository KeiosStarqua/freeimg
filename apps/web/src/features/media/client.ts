import { FreeMedia, MemoryStore, MediaError } from '@fimgur/media'
import { createMediaTransport } from './media-transport.ts'

let client: FreeMedia | null = null
let uploads: FreeMedia | null = null

function makeClient() {
  return new FreeMedia({
    transport: createMediaTransport(),
    store: new MemoryStore(),
    retryAttempts: 2,
    retryBaseMs: 700,
  })
}

/** Lazy browser FreeMedia client for browsing; separate transport from uploads. */
export function mediaClient(): FreeMedia {
  if (!client) client = makeClient()
  return client
}

/** Upload client keeps its serialized PUTs off the browse transport. */
export function uploadClient(): FreeMedia {
  if (!uploads) uploads = makeClient()
  return uploads
}

export function friendlyError(e: unknown): string {
  const code = e instanceof MediaError ? ((e as any).code as string) : ''
  const map: Record<string, string> = {
    MANIFEST_UNAVAILABLE: 'Image metadata is unavailable on the network right now.',
    INSUFFICIENT_SHARDS: 'Not enough copies are reachable to recover this image.',
    KEY_UNAVAILABLE: 'The key for this image is unavailable.',
    CORRUPT: 'The image failed integrity verification.',
    CORRUPT_CACHE: 'Cached image data is corrupt.',
    OFFLINE: 'Cannot reach the local Freenet node.',
    TIMEOUT: 'The Freenet node timed out.',
    INVALID: 'This link is not a valid Fimgur reference.',
    UNSUPPORTED: 'This reference is not supported.',
  }
  return map[code] || (e instanceof Error ? e.message : String(e))
}
