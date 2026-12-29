import * as React from 'react'
import { CheckCircle, Info, WarningCircle } from '@phosphor-icons/react'
import { cn } from '../lib/utils.ts'

export type AlertVariant = 'default' | 'success' | 'warning' | 'error' | 'info'

const icons = {
  default: Info,
  info: Info,
  success: CheckCircle,
  warning: WarningCircle,
  error: WarningCircle,
} as const

export function Alert({
  variant = 'default',
  className,
  children,
  ...props
}: React.ComponentProps<'div'> & { variant?: AlertVariant }) {
  const Icon = icons[variant]
  return (
    <div
      data-slot="alert"
      data-variant={variant}
      role="alert"
      className={cn('fui-alert', className)}
      {...props}
    >
      <Icon size={20} aria-hidden="true" />
      {children}
    </div>
  )
}

export function AlertTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="alert-title" className={cn('fui-alert-title', className)} {...props} />
}

export function AlertDescription({ className, ...props }: React.ComponentProps<'p'>) {
  return (
    <p data-slot="alert-description" className={cn('fui-alert-description', className)} {...props} />
  )
}
