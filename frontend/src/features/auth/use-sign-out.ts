import { useMutation } from '@tanstack/react-query'
import { useToast } from '@/components/ui/use-toast'
import { authFormError } from '@/features/auth/auth-form-error'
import { signOut } from '@/features/auth/auth.service'
import { useAuthSession } from '@/features/auth/use-auth-session'

export function useSignOut() {
  const { clearSession } = useAuthSession()
  const { showToast } = useToast()

  return useMutation({
    mutationFn: signOut,
    retry: false,
    gcTime: 0,
    onSuccess: () => {
      clearSession()
    },
    onError: (error: unknown) => {
      showToast(authFormError(error))
    },
  })
}
