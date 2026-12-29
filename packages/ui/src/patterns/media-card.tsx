import type { ReactNode } from 'react'
import { ArrowsOutSimple, EyeSlash } from '@phosphor-icons/react'
import { IconButton } from '../components/icon-button.tsx'
import { Skeleton } from '../components/skeleton.tsx'
import { cn } from '../lib/utils.ts'

export type MediaCardStatus = 'loading' | 'ready' | 'unavailable' | 'sensitive'

export function MediaCard({
  src,
  alt,
  title,
  status = 'ready',
  badge,
  actions,
  onOpen,
}: {
  src?: string
  alt: string
  title?: string
  status?: MediaCardStatus
  badge?: ReactNode
  actions?: ReactNode
  onOpen?: () => void
}) {
  return (
    <article className={cn('fui-media-card')}>
      {status === 'loading' ? (
        <Skeleton className="fui-media-card-media" />
      ) : (
        <div className="fui-media-card-media">
          {status === 'sensitive' ? (
            <>
              <EyeSlash size={24} aria-hidden="true" />
              <p className="fui-empty-description">Sensitive content hidden. Open to view.</p>
            </>
          ) : status === 'unavailable' ? (
            <p className="fui-empty-description">
              Could not retrieve this image. Open details to see network status or retry.
            </p>
          ) : src ? (
            <img src={src} alt={alt} loading="lazy" />
          ) : (
            <p className="fui-empty-description">No preview available.</p>
          )}
          {badge || onOpen ? (
            <div className="fui-media-card-overlay">
              {badge}
              {onOpen ? (
                <IconButton
                  label={`Open ${title ?? alt}`}
                  icon={<ArrowsOutSimple size={20} aria-hidden="true" />}
                  onClick={onOpen}
                />
              ) : null}
            </div>
          ) : null}
        </div>
      )}
      {title ? (
        <div className="fui-media-card-body">
          <span className="fui-media-card-title">{title}</span>
        </div>
      ) : null}
      {actions ? <div className="fui-media-card-actions">{actions}</div> : null}
    </article>
  )
}
