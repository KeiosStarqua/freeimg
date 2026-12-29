import * as React from 'react'
import { cn } from '../lib/utils.ts'

export function Separator({
  orientation = 'horizontal',
  decorative = true,
  className,
  ...props
}: React.ComponentProps<'div'> & {
  orientation?: 'horizontal' | 'vertical'
  decorative?: boolean
}) {
  return (
    <div
      data-slot="separator"
      data-orientation={orientation}
      role={decorative ? undefined : 'separator'}
      aria-orientation={decorative ? undefined : orientation}
      className={cn('fui-separator', className)}
      {...props}
    />
  )
}
