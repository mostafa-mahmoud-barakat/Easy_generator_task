import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { LoadingScreen } from '@/components/ui/loading-indicator'
import { useVerifiedSession } from '@/features/application/use-verified-session'
import { useSignOut } from '@/features/auth/use-sign-out'

export function ApplicationPage() {
  const navigate = useNavigate()
  const session = useVerifiedSession()
  const signOutMutation = useSignOut()

  function handleSignOut() {
    signOutMutation.mutate(undefined, {
      onSuccess: () => {
        void navigate('/signin', { replace: true })
      },
    })
  }

  if (!session.isAuthenticated) {
    return null
  }

  if (session.status === 'checking' || session.isLoadingUser) {
    return <LoadingScreen label="Checking your session" />
  }

  if (session.status === 'error' || !session.user) {
    return (
      <main className="grid min-h-svh place-items-center bg-stone-100 px-4">
        <div className="w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-semibold text-stone-950">We could not verify your session.</h1>
          <p className="mt-2 text-sm leading-6 text-stone-600">Check your connection and try again.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button type="button" onClick={session.retry}>
              Try again
            </Button>
            <Button
              type="button"
              variant="secondary"
              loading={signOutMutation.isPending}
              loadingLabel="Signing out..."
              onClick={handleSignOut}
            >
              Sign out
            </Button>
          </div>
        </div>
      </main>
    )
  }

  return (
    <div className="min-h-svh bg-stone-100 text-stone-900">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <p className="text-sm font-medium text-teal-800">Your account</p>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-stone-700">{session.user.name}</p>
            <Button
              type="button"
              variant="secondary"
              loading={signOutMutation.isPending}
              loadingLabel="Signing out..."
              onClick={handleSignOut}
            >
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-950">Welcome to the application.</h1>
        <p className="mt-3 text-sm text-stone-600">Signed in as {session.user.email}</p>
      </main>
    </div>
  )
}
