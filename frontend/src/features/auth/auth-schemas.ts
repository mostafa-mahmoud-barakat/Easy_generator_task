import { z } from 'zod'
import {
  EMAIL_MAX_LENGTH,
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
  PASSWORD_COMPLEXITY_PATTERN,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  SIGN_IN_PASSWORD_MIN_LENGTH,
} from '@/features/auth/password-rules'

function emailField() {
  return z
    .string()
    .trim()
    .toLowerCase()
    .max(EMAIL_MAX_LENGTH, 'Email must be 254 characters or fewer.')
    .pipe(z.email('Enter a valid email address.'))
}

export const signUpSchema = z.object({
  email: emailField(),
  name: z
    .string()
    .trim()
    .min(NAME_MIN_LENGTH, 'Name must be at least 3 characters.')
    .max(NAME_MAX_LENGTH, 'Name must be 100 characters or fewer.'),
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, 'Password must be at least 8 characters.')
    .max(PASSWORD_MAX_LENGTH, 'Password must be 128 characters or fewer.')
    .regex(
      PASSWORD_COMPLEXITY_PATTERN,
      'Password must include a letter, a number, and a special character that is not a space.',
    ),
})

export const signInSchema = z.object({
  email: emailField(),
  password: z
    .string()
    .min(SIGN_IN_PASSWORD_MIN_LENGTH, 'Enter your password.')
    .max(PASSWORD_MAX_LENGTH, 'Password must be 128 characters or fewer.'),
})

export type SignUpFormValues = z.infer<typeof signUpSchema>
export type SignInFormValues = z.infer<typeof signInSchema>
