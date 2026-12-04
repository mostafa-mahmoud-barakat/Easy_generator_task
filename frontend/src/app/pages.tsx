import { lazy, Suspense, type ReactNode } from 'react'
import { LoadingScreen } from '@/components/ui/loading-indicator'

const SignUpPage = lazy(() =>
  import('@/features/auth/sign-up-page').then((module) => ({ default: module.SignUpPage })),
)

const SignInPage = lazy(() =>
  import('@/features/auth/sign-in-page').then((module) => ({ default: module.SignInPage })),
)

const ApplicationPage = lazy(() =>
  import('@/features/application/application-page').then((module) => ({
    default: module.ApplicationPage,
  })),
)

function LoadingPage({ children }: { children: ReactNode }) {
  return <Suspense fallback={<LoadingScreen label="Loading" />}>{children}</Suspense>
}

export function SignUpRoute() {
  return (
    <LoadingPage>
      <SignUpPage />
    </LoadingPage>
  )
}

export function SignInRoute() {
  return (
    <LoadingPage>
      <SignInPage />
    </LoadingPage>
  )
}

export function ApplicationRoute() {
  return (
    <LoadingPage>
      <ApplicationPage />
    </LoadingPage>
  )
}
