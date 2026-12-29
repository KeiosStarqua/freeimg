import * as React from 'react'
import { cn } from '../lib/utils.ts'

export function Label({ className, ...props }: React.ComponentProps<'label'>) {
  return <label data-slot="label" className={cn('fui-label', className)} {...props} />
}
