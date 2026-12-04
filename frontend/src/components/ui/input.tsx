import type { ComponentProps } from 'react'
import { textFieldClassName } from '@/components/ui/ui-classes'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      {...props}
      className={[textFieldClassName, className].filter(Boolean).join(' ')}
    />
  )
}
