import { cleanup, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getAccessToken, setAccessToken } from '@/api/client'
import type { User } from '@/api/contracts'
import { queryKeys } from '@/api/query-keys'
import { signOut } from '@/features/auth/auth.service'
import { getCurrentUser } from '@/features/user/user.service'
import { renderApp } from '@/test/render-app'

vi.mock('@/features/user/user.service', () => ({
  getCurrentUser: vi.fn(),
}))

vi.mock('@/features/auth/auth.service', () => ({
  signOut: vi.fn(),
}))

const profile: User = {
  id: '507f1f77bcf86cd799439011',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
}

const getCurrentUserMock = vi.mocked(getCurrentUser)
const signOutMock = vi.mocked(signOut)

describe('routing', () => {
  beforeEach(() => {
    getCurrentUserMock.mockReset()
    getCurrentUserMock.mockResolvedValue(profile)
    signOutMock.mockReset()
    signOutMock.mockResolvedValue(undefined)
  })

  it('sends an unauthenticated visit to /application to signin', async () => {
    renderApp('/application')

    expect(screen.queryByRole('heading', { name: 'Welcome to the application.' })).not.toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Welcome to the application.' })).not.toBeInTheDocument()
  })

  it('sends / to signin when signed out and to the application when signed in', async () => {
    renderApp('/')
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    cleanup()

    setAccessToken('example.not.a-real-token')
    renderApp('/')
    expect(await screen.findByRole('heading', { name: 'Welcome to the application.' })).toBeInTheDocument()
  })

  it('sends an authenticated visitor away from signin', async () => {
    setAccessToken('example.not.a-real-token')
    renderApp('/signin')

    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Welcome to the application.' })).toBeInTheDocument()
  })

  it('shows the welcome message only after the protected profile request succeeds', async () => {
    setAccessToken('example.not.a-real-token')
    renderApp('/application')

    expect(screen.queryByRole('heading', { name: 'Welcome to the application.' })).not.toBeInTheDocument()
    expect(screen.queryByText('Ada Lovelace')).not.toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Welcome to the application.' })).toBeInTheDocument()
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
    expect(screen.getByText('Signed in as ada@example.com')).toBeInTheDocument()
  })

  it('signs out, clears private cached data, and hides the profile', async () => {
    setAccessToken('example.not.a-real-token')
    const { user, client } = renderApp('/application')

    expect(await screen.findByRole('heading', { name: 'Welcome to the application.' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(signOutMock).toHaveBeenCalledOnce()
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Welcome to the application.' })).not.toBeInTheDocument()
    expect(screen.queryByText('Ada Lovelace')).not.toBeInTheDocument()
    expect(screen.queryByText('Signed in as ada@example.com')).not.toBeInTheDocument()
    expect(getAccessToken()).toBeNull()
    expect(client.getQueryData(queryKeys.currentUser)).toBeUndefined()
  })

  it('shows a fallback for an unknown route', () => {
    renderApp('/missing')

    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Continue' })).toHaveAttribute('href', '/')
  })
})
