import type { ReactNode } from 'react'
import { Link, Navigate } from 'react-router'
import { textLinkClassName } from '@/components/ui/ui-classes'
import { useAuthSession } from '@/features/auth/use-auth-session'

export function GuestRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuthSession()
  if (isAuthenticated) {
    return <Navigate to="/application" replace />
  }

  return children
}

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuthSession()
  if (!isAuthenticated) {
    return <Navigate to="/signin" replace />
  }

  return children
}

export function HomeRedirect() {
  const { isAuthenticated } = useAuthSession()
  return <Navigate to={isAuthenticated ? '/application' : '/signin'} replace />
}

export function NotFoundPage() {
  return (
    <main className="grid min-h-svh place-items-center bg-stone-100 px-4 text-center">
      <div className="max-w-md">
        <h1 className="text-2xl font-semibold text-stone-950">Page not found</h1>
        <p className="mt-2 text-sm text-stone-600">This address does not match a page.</p>
        <Link className={`${textLinkClassName} mt-6 inline-block`} to="/">
          Continue
        </Link>
      </div>
    </main>
  )
}
