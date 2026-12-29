import * as React from 'react'
import { cn } from '../lib/utils.ts'

export function Progress({
  value = 0,
  max = 100,
  className,
  ...props
}: React.ComponentProps<'div'> & { value?: number; max?: number }) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
  return (
    <div
      data-slot="progress"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={cn('fui-progress', className)}
      {...props}
    >
      <div
        data-slot="progress-indicator"
        className="fui-progress-indicator"
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
