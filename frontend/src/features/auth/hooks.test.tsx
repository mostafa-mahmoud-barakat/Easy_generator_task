import { QueryClientProvider, useQueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState, type ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/errors'
import { getAccessToken } from '@/api/client'
import type { SignInResponse, User } from '@/api/contracts'
import { queryKeys } from '@/api/query-keys'
import { createQueryClient } from '@/app/query-client'
import { useAuth } from '@/features/auth/use-auth'
import { useSignIn } from '@/features/auth/use-sign-in'
import { useSignUp } from '@/features/auth/use-sign-up'
import { signIn, signUp } from '@/features/auth/auth.service'
import { getCurrentUser } from '@/features/user/user.service'
import { AuthSessionProvider } from '@/features/auth/auth-session'
import { useAuthSession } from '@/features/auth/use-auth-session'

vi.mock('@/features/auth/auth.service', () => ({
  signUp: vi.fn(),
  signIn: vi.fn(),
}))

vi.mock('@/features/user/user.service', () => ({
  getCurrentUser: vi.fn(),
}))

const profile: User = {
  id: '507f1f77bcf86cd799439011',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
}

const signUpMock = vi.mocked(signUp)
const signInMock = vi.mocked(signIn)
const getCurrentUserMock = vi.mocked(getCurrentUser)

function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => createQueryClient())

  return (
    <QueryClientProvider client={client}>
      <AuthSessionProvider>{children}</AuthSessionProvider>
    </QueryClientProvider>
  )
}

function HookProbe() {
  const signUpMutation = useSignUp()
  const signInMutation = useSignIn()
  const currentUser = useAuth()
  const session = useAuthSession()
  const client = useQueryClient()

  return (
    <>
      <button
        type="button"
        onClick={() =>
          signUpMutation.mutate({
            email: 'ada@example.com',
            name: 'Ada Lovelace',
            password: 'Password1!',
          })
        }
      >
        Create account
      </button>
      <button
        type="button"
        onClick={() =>
          signInMutation.mutate({
            email: 'ada@example.com',
            password: 'Password1!',
          })
        }
      >
        Sign in
      </button>
      <button
        type="button"
        onClick={() =>
          signInMutation.mutate({
            email: 'ada@example.com',
            password: 'wrong-password',
          })
        }
      >
        Sign in with wrong password
      </button>
      <button type="button" onClick={() => session.setSession('manual-token')}>
        Set token
      </button>
      <button type="button" onClick={() => session.clearSession()}>
        Sign out
      </button>
      <p>{currentUser.user?.email ?? 'no-user'}</p>
      <p>{currentUser.isLoadingUser ? 'loading-user' : 'idle-user'}</p>
      <p>{client.getQueryData(queryKeys.currentUser) ? 'cached' : 'empty'}</p>
    </>
  )
}

describe('auth hooks', () => {
  beforeEach(() => {
    signUpMock.mockReset()
    signInMock.mockReset()
    getCurrentUserMock.mockReset()
  })

  it('registers through the signup mutation', async () => {
    signUpMock.mockResolvedValue(profile)
    render(<HookProbe />, { wrapper: Providers })

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    await waitFor(() => {
      expect(signUpMock).toHaveBeenCalledWith({
        email: 'ada@example.com',
        name: 'Ada Lovelace',
        password: 'Password1!',
      })
    })
    expect(getAccessToken()).toBeNull()
  })

  it('stores the session and profile after signin', async () => {
    signInMock.mockResolvedValue({
      accessToken: 'example.not.a-real-token',
      user: profile,
    })
    render(<HookProbe />, { wrapper: Providers })

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    await waitFor(() => {
      expect(screen.getByText('ada@example.com')).toBeInTheDocument()
    })
    expect(getAccessToken()).toBe('example.not.a-real-token')
    expect(screen.getByText('cached')).toBeInTheDocument()
  })

  it('does not fetch the profile before a session exists', () => {
    getCurrentUserMock.mockResolvedValue(profile)
    render(<HookProbe />, { wrapper: Providers })

    expect(getCurrentUserMock).not.toHaveBeenCalled()
    expect(screen.getByText('no-user')).toBeInTheDocument()
  })

  it('does not log out when signin fails', async () => {
    signInMock.mockRejectedValue(new ApiError(401, ['Invalid email or password']))
    render(<HookProbe />, { wrapper: Providers })
    fireEvent.click(screen.getByRole('button', { name: 'Set token' }))

    fireEvent.click(screen.getByRole('button', { name: 'Sign in with wrong password' }))

    await waitFor(() => {
      expect(signInMock).toHaveBeenCalled()
    })
    expect(getAccessToken()).toBe('manual-token')
  })

  it('drops a profile response that arrives after logout', async () => {
    let resolveUser: (user: User) => void = () => undefined
    getCurrentUserMock.mockImplementation(
      () =>
        new Promise<User>((resolve) => {
          resolveUser = resolve
        }),
    )
    render(<HookProbe />, { wrapper: Providers })
    fireEvent.click(screen.getByRole('button', { name: 'Set token' }))

    await waitFor(() => {
      expect(getCurrentUserMock).toHaveBeenCalled()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    resolveUser(profile)

    await waitFor(() => {
      expect(screen.getByText('empty')).toBeInTheDocument()
    })
    expect(screen.getByText('no-user')).toBeInTheDocument()
    expect(getAccessToken()).toBeNull()
  })

  it('does not restore a session from a signin that finishes after sign out', async () => {
    let resolveSignIn: (value: SignInResponse) => void = () => undefined
    signInMock.mockImplementation(
      () =>
        new Promise<SignInResponse>((resolve) => {
          resolveSignIn = resolve
        }),
    )
    render(<HookProbe />, { wrapper: Providers })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    await waitFor(() => {
      expect(signInMock).toHaveBeenCalled()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))

    await act(async () => {
      resolveSignIn({
        accessToken: 'late-token',
        user: profile,
      })
      await new Promise((resolve) => {
        setTimeout(resolve, 0)
      })
    })

    expect(getAccessToken()).toBeNull()
    expect(screen.getByText('no-user')).toBeInTheDocument()
    expect(screen.getByText('empty')).toBeInTheDocument()
  })
})
