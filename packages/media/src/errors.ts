// @ts-nocheck
// FreeMedia v1 errors. Codes are stable; user-facing messages never include
// key material or private filenames.
export class MediaError extends Error {
  constructor(code, message, detail = undefined) {
    super(message || code)
    this.name = 'MediaError'
    this.code = code
    if (detail !== undefined) this.detail = detail
  }
}
export const fail = (code, message, detail) => {
  throw new MediaError(code, message, detail)
}
export const CODES = {
  INVALID: 'INVALID',
  NOT_FOUND: 'NOT_FOUND',
  CORRUPT: 'CORRUPT',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  UNSUPPORTED: 'UNSUPPORTED',
  TOO_LARGE: 'TOO_LARGE',
  QUOTA: 'QUOTA',
  INSUFFICIENT_SHARDS: 'INSUFFICIENT_SHARDS',
  MANIFEST_UNAVAILABLE: 'MANIFEST_UNAVAILABLE',
  KEY_UNAVAILABLE: 'KEY_UNAVAILABLE',
  OFFLINE: 'OFFLINE',
  TIMEOUT: 'TIMEOUT',
  CANCELLED: 'CANCELLED',
  CORRUPT_CACHE: 'CORRUPT_CACHE',
  COMMIT_PENDING: 'COMMIT_PENDING',
}
