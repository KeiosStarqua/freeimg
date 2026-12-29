import * as React from 'react'
import { cn } from '../lib/utils.ts'

export function Input({
  invalid,
  className,
  ...props
}: React.ComponentProps<'input'> & { invalid?: boolean }) {
  return (
    <input
      data-slot="input"
      data-invalid={invalid ? 'true' : undefined}
      aria-invalid={invalid || undefined}
      className={cn('fui-input', className)}
      {...props}
    />
  )
}
