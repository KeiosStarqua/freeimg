import * as React from 'react'
import { CheckCircle, Info, WarningCircle } from '@phosphor-icons/react'
import { cn } from '../lib/utils.ts'

export type ToastVariant = 'default' | 'success' | 'warning' | 'error'

const icons = {
  default: Info,
  success: CheckCircle,
  warning: WarningCircle,
  error: WarningCircle,
} as const

export function Toast({
  title,
  description,
  variant = 'default',
  className,
  ...props
}: React.ComponentProps<'div'> & {
  title?: string
  description?: string
  variant?: ToastVariant
}) {
  const Icon = icons[variant]
  return (
    <div
      data-slot="toast"
      data-variant={variant}
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn('fui-toast', className)}
      {...props}
    >
      <Icon size={20} aria-hidden="true" />
      <div className="fui-toast-body">
        {title && <div className="fui-toast-title">{title}</div>}
        {description && <p className="fui-toast-description">{description}</p>}
      </div>
    </div>
  )
}

export function ToastViewport({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="toast-viewport"
      aria-live="polite"
      className={cn('fui-toast-viewport', className)}
      {...props}
    />
  )
}
