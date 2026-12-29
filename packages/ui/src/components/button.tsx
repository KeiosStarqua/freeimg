import * as React from 'react'
import { cn } from '../lib/utils.ts'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'link'
export type ButtonSize = 'sm' | 'default' | 'lg' | 'icon'

export function buttonVariants({
  variant = 'primary',
  size = 'default',
  className,
}: {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
} = {}): string {
  return cn('fui-button', className)
}

export function Button({
  variant = 'primary',
  size = 'default',
  busy = false,
  className,
  disabled,
  ...props
}: React.ComponentProps<'button'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  busy?: boolean
}) {
  return (
    <button
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-busy={busy ? 'true' : undefined}
      aria-busy={busy || undefined}
      disabled={disabled || busy}
      className={buttonVariants({ variant, size, className })}
      {...props}
    />
  )
}
