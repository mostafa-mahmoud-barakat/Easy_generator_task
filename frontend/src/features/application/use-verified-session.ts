import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { getAccessToken } from '@/api/client'
import { queryKeys } from '@/api/query-keys'
import { useAuth } from '@/features/auth/use-auth'

export function useVerifiedSession() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<'checking' | 'ready' | 'error'>('checking')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!auth.isAuthenticated) {
      return
    }

    let active = true
    void queryClient
      .refetchQueries({ queryKey: queryKeys.currentUser }, { throwOnError: true })
      .then(() => {
        if (!active || getAccessToken() === null) {
          return
        }

        const user = queryClient.getQueryData(queryKeys.currentUser)
        setStatus(user ? 'ready' : 'error')
      })
      .catch(() => {
        if (!active || getAccessToken() === null) {
          return
        }

        setStatus('error')
      })

    return () => {
      active = false
    }
  }, [attempt, auth.isAuthenticated, queryClient])

  return {
    ...auth,
    status,
    retry: () => {
      setStatus('checking')
      setAttempt((value) => value + 1)
    },
  }
}
