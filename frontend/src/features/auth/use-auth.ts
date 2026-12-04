import { useCurrentUser } from '@/features/user/use-current-user'
import { useAuthSession } from '@/features/auth/use-auth-session'

export function useAuth() {
  const session = useAuthSession()
  const currentUser = useCurrentUser()

  return {
    isAuthenticated: session.isAuthenticated,
    user: currentUser.data ?? null,
    isLoadingUser: currentUser.isLoading,
    error: currentUser.error,
    signOut: session.clearSession,
  }
}
