import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { getAccessToken, setAccessToken } from '@/api/client'
import { installAdapter } from '@/test/install-adapter'
import { renderApp } from '@/test/render-app'

describe('protected profile request', () => {
  it('clears the session when the profile request returns 401', async () => {
    setAccessToken('expired-token')
    installAdapter(401, {
      statusCode: 401,
      message: 'Authentication required',
      error: 'Unauthorized',
    })
    renderApp('/application')

    expect(screen.queryByRole('heading', { name: 'Welcome to the application.' })).not.toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByText('Ada Lovelace')).not.toBeInTheDocument()
    expect(getAccessToken()).toBeNull()
  })
})
