import { useMutation } from '@tanstack/react-query'
import type { SignUpRequest } from '@/api/contracts'
import { signUp } from '@/features/auth/auth.service'

export function useSignUp() {
  return useMutation({
    mutationFn: (input: SignUpRequest) => signUp(input),
    retry: false,
    gcTime: 0,
  })
}
