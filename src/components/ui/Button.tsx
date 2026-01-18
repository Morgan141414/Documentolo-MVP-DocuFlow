import type { ButtonHTMLAttributes } from 'react'

import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md'

export default function Button(
  props: ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: Variant
    size?: Size
  },
) {
  const { className, variant = 'primary', size = 'md', ...rest } = props

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-xl font-medium transition',
        'focus:outline-none focus:ring-2 focus:ring-black/20',
        'disabled:pointer-events-none disabled:opacity-50',
        size === 'sm' ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-sm',
        variant === 'primary' && 'bg-black text-white hover:bg-black/90',
        variant === 'secondary' &&
          'border border-slate-200 bg-white text-slate-900 hover:bg-slate-50',
        variant === 'ghost' && 'bg-transparent text-slate-900 hover:bg-slate-100',
        variant === 'danger' && 'bg-rose-600 text-white hover:bg-rose-700',
        className,
      )}
      {...rest}
    />
  )
}
