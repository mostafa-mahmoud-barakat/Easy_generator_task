import type { SignInRequest, SignInResponse, SignUpRequest, User } from '@/api/contracts'
import { api } from '@/api/client'

export async function signUp(input: SignUpRequest): Promise<User> {
  const response = await api.post<User>('/auth/signup', input)
  return response.data
}

export async function signIn(input: SignInRequest): Promise<SignInResponse> {
  const response = await api.post<SignInResponse>('/auth/signin', input)
  return response.data
}

export async function signOut(): Promise<void> {
  await api.post('/auth/logout', undefined, { attachAuth: true })
}
