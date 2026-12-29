import { FreeMedia, MemoryStore, MediaError } from '@fimgur/media'
import { createMediaTransport } from './media-transport.ts'

let client: FreeMedia | null = null

/** Lazy browser FreeMedia client (no Freenet/location access at module load). */
export function mediaClient(): FreeMedia {
  if (!client) {
    client = new FreeMedia({
      transport: createMediaTransport(),
      store: new MemoryStore(),
      retryAttempts: 2,
      retryBaseMs: 700,
    })
  }
  return client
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
