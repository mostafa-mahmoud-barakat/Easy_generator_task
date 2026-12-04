import { createContext, useContext } from 'react'

export interface AuthSessionContextValue {
  isAuthenticated: boolean
  setSession: (accessToken: string) => void
  clearSession: () => void
}

export const AuthSessionContext = createContext<AuthSessionContextValue | null>(null)

export function useAuthSession(): AuthSessionContextValue {
  const value = useContext(AuthSessionContext)
  if (!value) {
    throw new Error('useAuthSession must be used within AuthSessionProvider')
  }

  return value
}
