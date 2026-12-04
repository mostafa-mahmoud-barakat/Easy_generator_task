import type { ButtonHTMLAttributes } from 'react'
import { LoadingIndicator } from '@/components/ui/loading-indicator'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean
  loadingLabel?: string
  variant?: 'primary' | 'secondary'
}

const variants = {
  primary:
    'border border-teal-800 bg-teal-800 text-white hover:bg-teal-900 focus-visible:outline-teal-800',
  secondary:
    'border border-stone-300 bg-white text-stone-800 hover:bg-stone-50 focus-visible:outline-teal-800',
}

export function Button({
  loading = false,
  loadingLabel = 'Loading',
  variant = 'primary',
  children,
  disabled,
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={[
        'inline-flex min-h-11 items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-70',
        variants[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {loading ? <LoadingIndicator label={loadingLabel} /> : children}
    </button>
  )
}
