import { QueryClientProvider, useQueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { useEffect, useState, type ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import type { User } from '@/api/contracts'
import { getAccessToken } from '@/api/client'
import { queryKeys } from '@/api/query-keys'
import { createQueryClient } from '@/app/query-client'
import { AuthSessionProvider } from '@/features/auth/auth-session'
import { useAuthSession } from '@/features/auth/use-auth-session'

const user: User = {
  id: '507f1f77bcf86cd799439011',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
}

function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => createQueryClient())

  return (
    <QueryClientProvider client={client}>
      <AuthSessionProvider>{children}</AuthSessionProvider>
    </QueryClientProvider>
  )
}

function SessionProbe() {
  const session = useAuthSession()
  const client = useQueryClient()

  useEffect(() => {
    client.setQueryData(queryKeys.currentUser, user)
  }, [client])

  return (
    <>
      <p>{session.isAuthenticated ? 'signed-in' : 'signed-out'}</p>
      <button type="button" onClick={() => session.setSession('memory-token')}>
        Set session
      </button>
      <button type="button" onClick={() => session.clearSession()}>
        Clear session
      </button>
      <p>{client.getQueryData(queryKeys.currentUser) ? 'cached' : 'empty'}</p>
    </>
  )
}

describe('authentication session', () => {
  it('keeps the token for the tab and clears private cache on logout', () => {
    render(<SessionProbe />, { wrapper: Providers })

    expect(screen.getByText('signed-out')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Set session' }))
    expect(screen.getByText('signed-in')).toBeInTheDocument()
    expect(getAccessToken()).toBe('memory-token')
    expect(sessionStorage.getItem('accessToken')).toBe('memory-token')
    expect(screen.getByText('cached')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Clear session' }))
    expect(screen.getByText('signed-out')).toBeInTheDocument()
    expect(screen.getByText('empty')).toBeInTheDocument()
    expect(getAccessToken()).toBeNull()
    expect(sessionStorage.getItem('accessToken')).toBeNull()
  })
})
