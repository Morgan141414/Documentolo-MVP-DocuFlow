import type { InputHTMLAttributes } from 'react'

import { cn } from '@/lib/cn'

export default function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  const { className, ...rest } = props
  return (
    <input
      className={cn(
        'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm',
        'placeholder:text-slate-400',
        'focus:outline-none focus:ring-2 focus:ring-black/10',
        className,
      )}
      {...rest}
    />
  )
}
