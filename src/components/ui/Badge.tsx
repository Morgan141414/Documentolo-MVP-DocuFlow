import type { HTMLAttributes } from 'react'

import { cn } from '@/lib/cn'

type Variant = 'neutral' | 'success' | 'warning' | 'danger' | 'info'

export default function Badge(
  props: HTMLAttributes<HTMLSpanElement> & {
    variant?: Variant
  },
) {
  const { className, variant = 'neutral', ...rest } = props
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-1 text-xs',
        variant === 'neutral' && 'border-slate-200 bg-slate-50 text-slate-700',
        variant === 'success' && 'border-emerald-200 bg-emerald-50 text-emerald-800',
        variant === 'warning' && 'border-amber-200 bg-amber-50 text-amber-800',
        variant === 'danger' && 'border-rose-200 bg-rose-50 text-rose-800',
        variant === 'info' && 'border-sky-200 bg-sky-50 text-sky-800',
        className,
      )}
      {...rest}
    />
  )
}
