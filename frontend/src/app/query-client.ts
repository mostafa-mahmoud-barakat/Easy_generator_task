import { QueryClient } from '@tanstack/react-query'
import { isApiError } from '@/api/errors'

export function retryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= 1 || !isApiError(error)) {
    return false
  }

  if (error.status >= 400 && error.status < 500) {
    return false
  }

  return error.isNetworkError || error.status >= 500
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: retryQuery,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        staleTime: 60_000,
      },
      mutations: {
        retry: false,
      },
    },
  })
}

export const queryClient = createQueryClient()
