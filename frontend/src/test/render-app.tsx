import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { createQueryClient } from '@/app/query-client'
import { createAppRoutes } from '@/app/router'
import { ToastProvider } from '@/components/ui/toast-provider'
import { AuthSessionProvider } from '@/features/auth/auth-session'

export function renderApp(path = '/signin') {
  const client = createQueryClient()
  const router = createMemoryRouter(createAppRoutes(), { initialEntries: [path] })
  const user = userEvent.setup()

  const view = render(
    <QueryClientProvider client={client}>
      <AuthSessionProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AuthSessionProvider>
    </QueryClientProvider>,
  )

  return { ...view, client, router, user }
}
