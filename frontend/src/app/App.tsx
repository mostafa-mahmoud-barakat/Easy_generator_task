import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router'
import { queryClient } from '@/app/query-client'
import { router } from '@/app/router'
import { ToastProvider } from '@/components/ui/toast-provider'
import { AuthSessionProvider } from '@/features/auth/auth-session'

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthSessionProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AuthSessionProvider>
    </QueryClientProvider>
  )
}
