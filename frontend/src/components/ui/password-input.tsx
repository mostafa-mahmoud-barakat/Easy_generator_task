import { Eye, EyeOff } from 'lucide-react'
import { useState, type ComponentProps } from 'react'
import { textFieldClassName } from '@/components/ui/ui-classes'

type PasswordInputProps = Omit<ComponentProps<'input'>, 'type'>

export function PasswordInput({ disabled, className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      <input
        {...props}
        disabled={disabled}
        type={visible ? 'text' : 'password'}
        className={[textFieldClassName, 'pr-12', className].filter(Boolean).join(' ')}
      />
      <button
        type="button"
        disabled={disabled}
        aria-pressed={visible}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute inset-y-1 right-1 inline-flex w-10 items-center justify-center rounded-md text-stone-600 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 disabled:cursor-not-allowed"
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
      </button>
    </div>
  )
}
