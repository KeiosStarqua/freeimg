import { cn } from '../lib/utils.ts'

export type NetworkStatusState =
  | 'local'
  | 'publishing'
  | 'acknowledged'
  | 'verified'
  | 'partial'
  | 'unavailable'
  | 'unknown'

const statusLabels: Record<NetworkStatusState, string> = {
  local: 'Local · not yet published',
  publishing: 'Publishing…',
  acknowledged: 'Published · verification pending',
  verified: 'Available when last checked',
  partial: 'Partially available · Retry',
  unavailable: 'Could not retrieve · Retry',
  unknown: 'Availability unknown',
}

export function NetworkStatus({
  status,
  label,
  detail,
  className,
  title,
}: {
  status: NetworkStatusState
  label?: string
  detail?: string
  className?: string
  title?: string
}) {
  const text = [label ?? statusLabels[status], detail].filter(Boolean).join(' · ')
  return (
    <span className={cn('fui-network-status', className)} data-status={status} role="status" title={title}>
      <span className="fui-network-dot" aria-hidden="true" />
      <span>{text}</span>
    </span>
  )
}
