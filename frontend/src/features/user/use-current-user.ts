import { CancelledError } from '@tanstack/query-core'
import { useQuery } from '@tanstack/react-query'
import { getAccessToken } from '@/api/client'
import { queryKeys } from '@/api/query-keys'
import { retryQuery } from '@/app/query-client'
import { useAuthSession } from '@/features/auth/use-auth-session'
import { getCurrentUser } from '@/features/user/user.service'

export function useCurrentUser() {
  const { isAuthenticated } = useAuthSession()

  return useQuery({
    queryKey: queryKeys.currentUser,
    enabled: isAuthenticated,
    retry: retryQuery,
    queryFn: async ({ signal }) => {
      const token = getAccessToken()
      try {
        const user = await getCurrentUser(signal)
        if (getAccessToken() !== token) {
          throw new CancelledError({ silent: true })
        }

        return user
      } catch (error) {
        if (getAccessToken() !== token) {
          throw new CancelledError({ silent: true })
        }

        throw error
      }
    },
  })
}
