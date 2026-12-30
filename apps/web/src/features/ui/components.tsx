import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Check, Copy, WarningCircle } from '@phosphor-icons/react'
import { Button } from '@freeimg/ui/components/button.tsx'
import { IconButton as UiIconButton } from '@freeimg/ui/components/icon-button.tsx'
import { Toast as UiToast } from '@freeimg/ui/components/toast.tsx'
import {
  Dialog as UiDialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@freeimg/ui/components/dialog.tsx'
import { EmptyState as UiEmptyState } from '@freeimg/ui/patterns/empty-state.tsx'
import { NetworkStatus } from '@freeimg/ui/patterns/network-status.tsx'
import type { NetworkEvidence, NetworkPhase } from '../network/status.ts'
import { formatBytes, statusLabel } from '../network/status.ts'

const SHORT_LABELS: Record<NetworkPhase, string> = {
  local: 'Local',
  publishing: 'Publishing',
  acknowledged: 'Published',
  verified: 'Available',
  partial: 'Partial',
  unavailable: 'Unavailable',
  unknown: 'Unknown',
}

export function StatusBadge({
  evidence,
  compact,
  className,
}: {
  evidence: NetworkEvidence
  compact?: boolean
  className?: string
}) {
  return (
    <NetworkStatus
      status={evidence.phase}
      label={compact ? SHORT_LABELS[evidence.phase] ?? SHORT_LABELS.unknown : statusLabel(evidence.phase)}
      detail={compact ? undefined : evidence.detail || undefined}
      className={className}
      title={evidence.detail || undefined}
    />
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
  className?: string
}) {
  return <UiEmptyState icon={icon} title={title} description={description} action={action} className={className} />
}

export function Toast({
  message,
  tone = 'info',
  onDismiss,
  className,
}: {
  message: string
  tone?: 'success' | 'error' | 'info'
  onDismiss?: () => void
  className?: string
}) {
  return (
    <UiToast
      variant={tone === 'info' ? 'default' : tone}
      description={message}
      onDismiss={onDismiss}
      className={className}
    />
  )
}

export function Dialog({
  open,
  title,
  onClose,
  children,
  footer,
  labelId,
  className,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  labelId?: string
  className?: string
}) {
  const autoId = useId()
  return (
    <UiDialog open={open} onOpenChange={(next) => { if (!next) onClose() }}>
      <DialogContent className={className} aria-labelledby={labelId ?? autoId}>
        <DialogHeader>
          <DialogTitle id={labelId ?? autoId}>{title}</DialogTitle>
        </DialogHeader>
        <div className="f-dialog-body">{children}</div>
        {footer ? <DialogFooter>{footer}</DialogFooter> : null}
      </DialogContent>
    </UiDialog>
  )
}

export function ContractDetails({
  evidence,
  className,
}: {
  evidence: NetworkEvidence
  className?: string
}) {
  return (
    <details className={`f-details${className ? ` ${className}` : ''}`}>
      <summary>Network details</summary>
      <dl className="f-details-grid">
        {evidence.contractId && (
          <>
            <dt>Contract ID</dt>
            <dd className="f-mono">
              <span>{evidence.contractId}</span>
              <CopyButton value={evidence.contractId} label="Copy" copiedLabel="Copied" />
            </dd>
          </>
        )}
        {evidence.contentHash && (
          <>
            <dt>Content hash</dt>
            <dd className="f-mono">{evidence.contentHash}</dd>
          </>
        )}
        {evidence.verifiedBytes !== undefined && (
          <>
            <dt>Verified bytes</dt>
            <dd className="f-mono">{formatBytes(evidence.verifiedBytes)}</dd>
          </>
        )}
        {evidence.checkedAt !== undefined && Number.isFinite(evidence.checkedAt) && (
          <>
            <dt>Last checked</dt>
            <dd>{new Date(evidence.checkedAt).toLocaleString()}</dd>
          </>
        )}
      </dl>
    </details>
  )
}

export function IconButton({
  label,
  onClick,
  children,
  disabled,
  className,
  title,
}: {
  label: string
  onClick: () => void
  children: ReactNode
  disabled?: boolean
  className?: string
  title?: string
}) {
  return (
    <UiIconButton
      label={label}
      title={title}
      disabled={disabled}
      className={className}
      icon={children}
      onClick={onClick}
    />
  )
}

export function CopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied',
  onCopied,
  className,
  variant = 'secondary',
}: {
  value: string
  label?: string
  copiedLabel?: string
  onCopied?: () => void
  className?: string
  variant?: 'primary' | 'secondary'
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'error'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setState('copied')
      onCopied?.()
    } catch {
      setState('error')
    }
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setState('idle'), 1500)
  }

  const Icon = state === 'copied' ? Check : state === 'error' ? WarningCircle : Copy
  const text = state === 'copied' ? copiedLabel : state === 'error' ? 'Copy failed' : label

  return (
    <Button variant={variant} size="sm" className={className} onClick={onCopy}>
      <Icon size={16} aria-hidden="true" />
      <span aria-live={state === 'error' ? 'assertive' : 'polite'}>{text}</span>
    </Button>
  )
}

export function ConfirmDialog({
  open,
  title,
  confirmLabel,
  cancelLabel = 'Cancel',
  busy = false,
  tone = 'danger',
  onConfirm,
  onClose,
  children,
}: {
  open: boolean
  title: string
  confirmLabel: string
  cancelLabel?: string
  busy?: boolean
  tone?: 'danger' | 'primary'
  onConfirm: () => void
  onClose: () => void
  children: ReactNode
}) {
  return (
    <Dialog
      open={open}
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="f-btn f-btn--secondary" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={'f-btn ' + (tone === 'danger' ? 'f-btn--danger-solid' : 'f-btn--primary')}
            disabled={busy}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      {children}
    </Dialog>
  )
}
