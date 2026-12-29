import type { ComponentProps } from 'react'
import { cn } from '../lib/utils.ts'

export type FilterChipProps = ComponentProps<'button'> & { selected?: boolean }

export function FilterChip({ selected = false, className, ...props }: FilterChipProps) {
  return (
    <button
      type="button"
      {...props}
      className={cn('fui-chip', className)}
      data-selected={selected ? 'true' : 'false'}
      aria-pressed={selected}
    />
  )
}
