import * as React from 'react'
import { cn } from '../lib/utils.ts'

export function IconButton({
  label,
  icon,
  className,
  type = 'button',
  ...props
}: React.ComponentProps<'button'> & { label: string; icon: React.ReactNode }) {
  return (
    <button
      type={type}
      data-slot="icon-button"
      aria-label={label}
      title={label}
      className={cn('fui-icon-button', className)}
      {...props}
    >
      {icon}
    </button>
  )
}
