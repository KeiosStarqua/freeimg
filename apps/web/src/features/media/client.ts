import { FreeMedia, MemoryStore, MediaError } from '@freeimg/media'
import { createMediaTransport } from './media-transport.ts'

let client: FreeMedia | null = null
let uploads: FreeMedia | null = null

function makeClient(connections = 1) {
  return new FreeMedia({
    transport: createMediaTransport({ connections }),
    store: new MemoryStore(),
    retryAttempts: 2,
    retryBaseMs: 700,
  })
}

/** Lazy browser FreeMedia client for browsing; a small pool so grid thumbnails fetch in parallel. */
export function mediaClient(): FreeMedia {
  if (!client) client = makeClient(12)
  return client
}

/** Upload client keeps its PUTs off the browse transport and uses a 2-connection pool. */
export function uploadClient(): FreeMedia {
  if (!uploads) uploads = makeClient(2)
  return uploads
}

export function friendlyError(e: unknown): string {
  const code = e instanceof MediaError ? ((e as any).code as string) : ''
  // Transport/validation details matter (e.g. a node timeout must not be
  // reported as an invalid share link); keep the generic copy only as fallback.
  if (code === 'INVALID' && e instanceof Error && e.message && e.message !== 'INVALID') {
    return e.message
  }
  const map: Record<string, string> = {
    MANIFEST_UNAVAILABLE: 'Image metadata is unavailable on the network right now.',
    INSUFFICIENT_SHARDS: 'Not enough copies are reachable to recover this image.',
    KEY_UNAVAILABLE: 'The key for this image is unavailable.',
    CORRUPT: 'The image failed integrity verification.',
    CORRUPT_CACHE: 'Cached image data is corrupt.',
    OFFLINE: 'Cannot reach the local Freenet node.',
    TIMEOUT: 'The Freenet node timed out.',
    INVALID: 'This link is not a valid Freeimg reference.',
    UNSUPPORTED: 'This reference is not supported.',
  }
  return map[code] || (e instanceof Error ? e.message : String(e))
}
