import { ArrowsClockwise, Trash } from '@phosphor-icons/react'
import { IconButton } from '../components/icon-button.tsx'
import { Progress } from '../components/progress.tsx'
import { cn } from '../lib/utils.ts'

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let index = 0
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024
    index += 1
  }
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[index]}`
}

export function UploadQueueItem({
  name,
  size,
  status,
  progress,
  thumbnailUrl,
  onRetry,
  onRemove,
}: {
  name: string
  size?: number
  status: string
  progress?: number
  thumbnailUrl?: string
  onRetry?: () => void
  onRemove?: () => void
}) {
  const detail = [size === undefined ? null : formatSize(size), status].filter(Boolean).join(' · ')
  const measured = typeof progress === 'number' && Number.isFinite(progress)

  return (
    <div className={cn('fui-queue-item')}>
      {thumbnailUrl ? (
        <img className="fui-queue-thumb" src={thumbnailUrl} alt="" />
      ) : (
        <div className="fui-queue-thumb" aria-hidden="true" />
      )}
      <div className="fui-queue-meta">
        <span className="fui-queue-name">{name}</span>
        <span className="fui-queue-detail">{detail}</span>
      </div>
      {onRetry || onRemove ? (
        <div className="fui-queue-actions">
          {onRetry ? (
            <IconButton
              label={`Retry ${name}`}
              icon={<ArrowsClockwise size={20} aria-hidden="true" />}
              onClick={onRetry}
            />
          ) : null}
          {onRemove ? (
            <IconButton
              label={`Remove ${name}`}
              icon={<Trash size={20} aria-hidden="true" />}
              onClick={onRemove}
            />
          ) : null}
        </div>
      ) : null}
      {measured ? (
        <div className="fui-queue-progress">
          <Progress value={progress} max={100} aria-label={`Upload progress for ${name}`} />
        </div>
      ) : null}
    </div>
  )
}
