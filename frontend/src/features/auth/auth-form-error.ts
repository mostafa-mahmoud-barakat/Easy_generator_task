import { isApiError } from '@/api/errors'

export function authFormError(error: unknown): string {
  if (!isApiError(error)) {
    return 'Something went wrong. Try again.'
  }

  if (error.isNetworkError) {
    return 'Unable to reach the server. Check your connection and try again.'
  }

  switch (error.status) {
    case 401:
      return 'Invalid email or password.'
    case 409:
      return 'Email is already registered.'
    case 429:
      return 'Too many attempts. Wait a moment and try again.'
    case 400:
      return 'Check the form and try again.'
    default:
      return 'Something went wrong. Try again.'
  }
}
