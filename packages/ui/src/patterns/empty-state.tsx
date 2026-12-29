import type { ReactNode } from 'react'
import { cn } from '../lib/utils.ts'

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('fui-empty-state', className)}>
      {icon ? <div aria-hidden="true">{icon}</div> : null}
      <h2 className="fui-empty-title">{title}</h2>
      {description ? <p className="fui-empty-description">{description}</p> : null}
      {action ? <div className="fui-empty-action">{action}</div> : null}
    </div>
  )
}
