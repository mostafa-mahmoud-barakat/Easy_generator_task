import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { SignInRequest, SignInResponse } from '@/api/contracts'
import { getAccessToken } from '@/api/client'
import { queryKeys } from '@/api/query-keys'
import { signIn } from '@/features/auth/auth.service'
import { isLatestSignInAttempt, startSignInAttempt } from '@/features/auth/sign-in-attempt'
import { useAuthSession } from '@/features/auth/use-auth-session'

interface SignInResult {
  attempt: number
  result: SignInResponse
}

export function useSignIn() {
  const queryClient = useQueryClient()
  const { setSession } = useAuthSession()

  return useMutation({
    mutationFn: async (input: SignInRequest): Promise<SignInResult> => {
      const attempt = startSignInAttempt()
      const result = await signIn(input)
      return { attempt, result }
    },
    retry: false,
    gcTime: 0,
    onSuccess: ({ attempt, result }) => {
      if (!isLatestSignInAttempt(attempt)) {
        return
      }

      setSession(result.accessToken)
      if (getAccessToken() !== result.accessToken) {
        return
      }

      queryClient.setQueryData(queryKeys.currentUser, result.user)
    },
  })
}
