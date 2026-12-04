export const EMAIL_MAX_LENGTH = 254
export const NAME_MIN_LENGTH = 3
export const NAME_MAX_LENGTH = 100
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128
export const SIGN_IN_PASSWORD_MIN_LENGTH = 1

export const PASSWORD_COMPLEXITY_PATTERN =
  /^(?=.*\p{L})(?=.*\d)(?=.*[^\p{L}\d\s]).+$/u

export interface PasswordRule {
  id: 'length' | 'letter' | 'number' | 'special'
  label: string
  met: boolean
}

export function getPasswordRules(password: string): readonly PasswordRule[] {
  return [
    {
      id: 'length',
      label: 'Use 8 to 128 characters',
      met: password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH,
    },
    {
      id: 'letter',
      label: 'Include a letter',
      met: /\p{L}/u.test(password),
    },
    {
      id: 'number',
      label: 'Include a number',
      met: /\d/u.test(password),
    },
    {
      id: 'special',
      label: 'Include a special character that is not a space',
      met: /[^\p{L}\d\s]/u.test(password),
    },
  ]
}
