import type { ReactNode } from 'react'
import { cn } from '../lib/utils.ts'

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className={cn('fui-empty-state')}>
      <h2 className="fui-empty-title">{title}</h2>
      {description ? <p className="fui-empty-description">{description}</p> : null}
      {action ? <div className="fui-empty-action">{action}</div> : null}
    </div>
  )
}
