import * as React from 'react'
import { cn } from '../lib/utils.ts'

export function Card({
  className,
  ...props
}: React.ComponentProps<'div'> & { 'data-size'?: 'default' | 'sm' }) {
  return <div data-slot="card" data-size="default" className={cn('fui-card', className)} {...props} />
}

export function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card-header" className={cn('fui-card-header', className)} {...props} />
}

export function CardTitle({ className, ...props }: React.ComponentProps<'h3'>) {
  return <h3 data-slot="card-title" className={cn('fui-card-title', className)} {...props} />
}

export function CardDescription({ className, ...props }: React.ComponentProps<'p'>) {
  return <p data-slot="card-description" className={cn('fui-card-description', className)} {...props} />
}

export function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card-content" className={cn('fui-card-content', className)} {...props} />
}

export function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card-footer" className={cn('fui-card-footer', className)} {...props} />
}
