import type { User } from '@/api/contracts'
import { api } from '@/api/client'

export async function getCurrentUser(signal?: AbortSignal): Promise<User> {
  const response = await api.get<User>('/auth/me', {
    signal,
    attachAuth: true,
  })
  return response.data
}
