import { createBrowserRouter, type RouteObject } from 'react-router'
import { ApplicationRoute, SignInRoute, SignUpRoute } from '@/app/pages'
import { GuestRoute, HomeRedirect, NotFoundPage, ProtectedRoute } from '@/features/auth/route-guards'

export function createAppRoutes(): RouteObject[] {
  return [
    { path: '/', element: <HomeRedirect /> },
    {
      path: '/signup',
      element: (
        <GuestRoute>
          <SignUpRoute />
        </GuestRoute>
      ),
    },
    {
      path: '/signin',
      element: (
        <GuestRoute>
          <SignInRoute />
        </GuestRoute>
      ),
    },
    {
      path: '/application',
      element: (
        <ProtectedRoute>
          <ApplicationRoute />
        </ProtectedRoute>
      ),
    },
    { path: '*', element: <NotFoundPage /> },
  ]
}

export const router = createBrowserRouter(createAppRoutes())
