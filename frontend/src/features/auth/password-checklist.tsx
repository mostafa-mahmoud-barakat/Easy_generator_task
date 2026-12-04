import { Check, Circle } from 'lucide-react'
import { getPasswordRules } from '@/features/auth/password-rules'

export function PasswordChecklist({ id, password }: { id: string; password: string }) {
  const rules = getPasswordRules(password)

  return (
    <ul id={id} aria-label="Password requirements" className="grid gap-1 text-sm">
      {rules.map((rule) => (
        <li key={rule.id} className={rule.met ? 'text-teal-800' : 'text-stone-500'}>
          <span className="sr-only">
            {rule.met ? 'Met' : 'Not met'}: {rule.label}
          </span>
          <span aria-hidden="true" className="inline-flex items-center gap-2">
            {rule.met ? <Check className="size-4 shrink-0" /> : <Circle className="size-4 shrink-0" />}
            {rule.label}
          </span>
        </li>
      ))}
    </ul>
  )
}
