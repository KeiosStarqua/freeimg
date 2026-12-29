import type * as React from 'react'
import { cn } from '../lib/utils.ts'
import { Label } from './label.tsx'

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string
  htmlFor?: string
  hint?: string
  error?: string
  children: React.ReactNode
  className?: string
}) {
  const message = error ?? hint
  return (
    <div data-slot="field" className={cn('fui-field', className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {message && (
        <p
          data-slot="field-hint"
          className="fui-field-hint"
          data-invalid={error ? 'true' : undefined}
          role={error ? 'alert' : undefined}
        >
          {message}
        </p>
      )}
    </div>
  )
}
