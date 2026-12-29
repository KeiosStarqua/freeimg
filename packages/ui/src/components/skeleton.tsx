import * as React from 'react'
import { cn } from '../lib/utils.ts'

export function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn('fui-skeleton', className)}
      {...props}
    />
  )
}
