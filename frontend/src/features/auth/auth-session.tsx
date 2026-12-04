import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getAccessToken, setAccessToken, setUnauthorizedHandler } from '@/api/client'
import { queryKeys } from '@/api/query-keys'
import { invalidateSignInAttempts } from '@/features/auth/sign-in-attempt'
import { AuthSessionContext, type AuthSessionContextValue } from '@/features/auth/use-auth-session'

export function AuthSessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [token, setToken] = useState<string | null>(() => getAccessToken())

  const clearSession = useCallback(() => {
    invalidateSignInAttempts()
    setAccessToken(null)
    setToken(null)
    void queryClient.cancelQueries({ queryKey: queryKeys.private })
    queryClient.removeQueries({ queryKey: queryKeys.private })
  }, [queryClient])

  const setSession = useCallback((accessToken: string) => {
    setAccessToken(accessToken)
    setToken(accessToken)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession()
    })
    return () => {
      setUnauthorizedHandler(null)
    }
  }, [clearSession])

  const value = useMemo<AuthSessionContextValue>(
    () => ({
      isAuthenticated: token !== null,
      setSession,
      clearSession,
    }),
    [clearSession, setSession, token],
  )

  return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>
}
