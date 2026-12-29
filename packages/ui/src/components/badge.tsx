import * as React from 'react'
import { cn } from '../lib/utils.ts'

export type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'brand'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'outline'

export function Badge({
  variant = 'default',
  className,
  ...props
}: React.ComponentProps<'span'> & { variant?: BadgeVariant }) {
  return (
    <span
      data-slot="badge"
      data-variant={variant}
      className={cn('fui-badge', className)}
      {...props}
    />
  )
}
