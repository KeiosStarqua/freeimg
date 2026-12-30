import { MediaError } from '@freeimg/media'
import { friendlyError } from '../media/client.ts'

export type NetworkPhase = 'local' | 'publishing' | 'acknowledged' | 'verified' | 'partial' | 'unavailable' | 'unknown'

export type NetworkEvidence = {
  phase: NetworkPhase
  detail?: string
  contractId?: string
  contentHash?: string
  verifiedBytes?: number
  checkedAt?: number
  reason?: string
}

const LABELS: Record<NetworkPhase, string> = {
  local: 'Local · not yet published',
  publishing: 'Publishing',
  acknowledged: 'Published',
  verified: 'Available when last checked',
  partial: 'Partially available · Retry',
  unavailable: 'Could not retrieve · Retry',
  unknown: 'Availability unknown',
}

const PHASE_BY_CODE: Record<string, NetworkPhase> = {
  OFFLINE: 'unavailable',
  TIMEOUT: 'unavailable',
  INSUFFICIENT_SHARDS: 'partial',
  CORRUPT: 'unavailable',
  CORRUPT_CACHE: 'unavailable',
  UNAUTHENTICATED: 'unavailable',
  MANIFEST_UNAVAILABLE: 'unavailable',
  KEY_UNAVAILABLE: 'unknown',
  NOT_FOUND: 'unavailable',
  INVALID: 'unknown',
  UNSUPPORTED: 'unknown',
  TOO_LARGE: 'local',
  COMMIT_PENDING: 'publishing',
  QUOTA: 'unavailable',
  CANCELLED: 'unknown',
}

const HINTS: Record<string, string> = {
  OFFLINE: 'Start or reconnect your local Freenet node, then retry.',
  TIMEOUT: 'Retry when the node responds, or check your connection.',
  INSUFFICIENT_SHARDS: 'Retry when more reachable copies respond.',
  CORRUPT: 'Retry the retrieval; the received copy did not pass verification.',
  CORRUPT_CACHE: 'Retry from the network; cached data did not pass verification.',
  UNAUTHENTICATED: 'Retry; the received content failed signature verification.',
  MANIFEST_UNAVAILABLE: 'Try this link again later when the metadata can be retrieved.',
  KEY_UNAVAILABLE: 'Check that you have the complete share reference, then retry.',
  NOT_FOUND: 'Try this link again later; the referenced object was not found in this attempt.',
  INVALID: 'Check that the complete share link was copied correctly.',
  UNSUPPORTED: 'Check that the link and client use the same supported format.',
  TOO_LARGE: 'Choose a smaller image that fits the FreeMedia size limit.',
  QUOTA: 'Retry later or use a node with available capacity.',
  CANCELLED: 'Retry when you are ready.',
  COMMIT_PENDING: 'Wait for the publish operation to finish.',
}

export function statusLabel(phase: NetworkPhase): string {
  return LABELS[phase] ?? LABELS.unknown
}

function errorCode(e: unknown): string {
  return e instanceof MediaError ? String((e as { code?: unknown }).code ?? '') : ''
}

function shortDetail(e: unknown): string {
  const text = friendlyError(e).trim().split('\n')[0]
  return text.length > 160 ? text.slice(0, 157) + '…' : text
}

export function statusFromError(e: unknown): NetworkEvidence {
  const code = errorCode(e)
  const phase = PHASE_BY_CODE[code] ?? 'unknown'
  const detail = shortDetail(e)
  return {
    phase,
    detail,
    ...(code ? { reason: code } : {}),
    ...(phase === 'partial' || phase === 'unavailable' ? { checkedAt: Date.now() } : {}),
  }
}

export function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0 B'
  if (n < 1024) return `${Math.round(n)} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`
  return `${(n / (1024 * 1024)).toFixed(1)} MiB`
}

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '0 ms'
  if (ms < 1000) return `${Math.round(ms)} ms`
  if (ms < 60000) return `${(ms / 1000).toFixed(1)} s`
  const minutes = Math.floor(ms / 60000)
  const seconds = Math.round((ms % 60000) / 1000)
  return `${minutes}m ${seconds}s`
}

export function describeShareError(e: unknown): string {
  const message = friendlyError(e).trim()
  const code = errorCode(e)
  if (code === 'INVALID' && !/link|reference|token/i.test(message)) return message
  const hint = HINTS[code]
  return hint ? `${message} ${hint}` : message
}
