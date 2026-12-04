import { screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/errors'
import type { User } from '@/api/contracts'
import { signIn, signUp } from '@/features/auth/auth.service'
import { getCurrentUser } from '@/features/user/user.service'
import { renderApp } from '@/test/render-app'

vi.mock('@/features/auth/auth.service', () => ({
  signUp: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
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

describe('signup page', () => {
  beforeEach(() => {
    signUpMock.mockReset()
    signInMock.mockReset()
    getCurrentUserMock.mockReset()
    getCurrentUserMock.mockResolvedValue(profile)
  })

  it('renders the registration form', async () => {
    const { user } = renderApp('/signup')

    expect(await screen.findByRole('heading', { name: 'Create an account' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'email')
    expect(screen.getByLabelText('Name')).toHaveAttribute('autocomplete', 'name')
    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'new-password')
    expect(screen.getByRole('list', { name: 'Password requirements' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/signin')

    await user.tab()
    expect(screen.getByLabelText('Email')).toHaveFocus()
    await user.tab()
    expect(screen.getByLabelText('Name')).toHaveFocus()
    await user.tab()
    expect(screen.getByLabelText('Password')).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Show password' })).toHaveFocus()
  })

  it('toggles password visibility', async () => {
    const { user } = renderApp('/signup')
    const password = screen.getByLabelText('Password')

    expect(password).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')
    await user.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(password).toHaveAttribute('type', 'password')
  })

  it('shows field errors and does not submit an empty form', async () => {
    const { user } = renderApp('/signup')

    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument()
    expect(screen.getByText('Name must be at least 3 characters.')).toBeInTheDocument()
    expect(screen.getByText('Password must be at least 8 characters.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true')
    expect(signUpMock).not.toHaveBeenCalled()
  })

  it('marks a short password as failing the length rule', async () => {
    const { user } = renderApp('/signup')
    await user.type(screen.getByLabelText('Password'), 'Aa1!')

    expect(screen.getByText('Not met: Use 8 to 128 characters')).toBeInTheDocument()
    expect(screen.getByText('Met: Include a letter')).toBeInTheDocument()
    expect(screen.getByText('Met: Include a number')).toBeInTheDocument()
    expect(screen.getByText('Met: Include a special character that is not a space')).toBeInTheDocument()
  })

  it('marks a password without a letter', async () => {
    const { user } = renderApp('/signup')
    await user.type(screen.getByLabelText('Password'), '12345678!')

    expect(screen.getByText('Not met: Include a letter')).toBeInTheDocument()
    expect(screen.getByText('Met: Use 8 to 128 characters')).toBeInTheDocument()
  })

  it('marks a password without a number', async () => {
    const { user } = renderApp('/signup')
    await user.type(screen.getByLabelText('Password'), 'Password!')

    expect(screen.getByText('Not met: Include a number')).toBeInTheDocument()
    expect(screen.getByText('Met: Include a letter')).toBeInTheDocument()
  })

  it('marks a password without a special character', async () => {
    const { user } = renderApp('/signup')
    await user.type(screen.getByLabelText('Password'), 'Password1')

    expect(screen.getByText('Not met: Include a special character that is not a space')).toBeInTheDocument()
    expect(screen.getByText('Met: Include a number')).toBeInTheDocument()
  })

  it('does not treat whitespace as the required special character', async () => {
    const { user } = renderApp('/signup')
    await user.type(screen.getByLabelText('Password'), 'Pass word1')

    expect(screen.getByText('Met: Use 8 to 128 characters')).toBeInTheDocument()
    expect(screen.getByText('Met: Include a letter')).toBeInTheDocument()
    expect(screen.getByText('Met: Include a number')).toBeInTheDocument()
    expect(screen.getByText('Not met: Include a special character that is not a space')).toBeInTheDocument()
  })

  it('marks a password longer than 128 characters', async () => {
    const { user } = renderApp('/signup')
    const password = screen.getByLabelText('Password')
    await user.click(password)
    await user.paste(`${'A'.repeat(127)}1!`)

    expect(screen.getByText('Not met: Use 8 to 128 characters')).toBeInTheDocument()
    expect(screen.getByText('Met: Include a letter')).toBeInTheDocument()
    expect(screen.getByText('Met: Include a number')).toBeInTheDocument()
    expect(screen.getByText('Met: Include a special character that is not a space')).toBeInTheDocument()
  })

  it('accepts a password without separate uppercase and lowercase letters', async () => {
    const { user } = renderApp('/signup')
    await user.type(screen.getByLabelText('Password'), 'password1!')

    expect(screen.getByText('Met: Use 8 to 128 characters')).toBeInTheDocument()
    expect(screen.getByText('Met: Include a letter')).toBeInTheDocument()
    expect(screen.getByText('Met: Include a number')).toBeInTheDocument()
    expect(screen.getByText('Met: Include a special character that is not a space')).toBeInTheDocument()
  })

  it('registers, clears the submitted password from the mutation cache, and redirects to signin', async () => {
    signUpMock.mockResolvedValue(profile)
    const { user, client } = renderApp('/signup')

    await user.type(screen.getByLabelText('Email'), '  Ada@Example.com ')
    await user.type(screen.getByLabelText('Name'), '  Ada Lovelace  ')
    await user.type(screen.getByLabelText('Password'), ' Password1!')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    const ready = await screen.findByText('Your account is ready. Sign in to continue.')
    expect(ready.closest('[role="status"]')).not.toBeNull()
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(signUpMock).toHaveBeenCalledWith({
      email: 'ada@example.com',
      name: 'Ada Lovelace',
      password: ' Password1!',
    })
    await waitFor(() => {
      expect(client.getMutationCache().getAll().every((mutation) => mutation.state.variables === undefined)).toBe(true)
    })
  })

  it('shows a duplicate email message', async () => {
    signUpMock.mockRejectedValue(new ApiError(409, ['Email is already registered']))
    const { user } = renderApp('/signup')

    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Name'), 'Ada Lovelace')
    await user.type(screen.getByLabelText('Password'), 'Password1!')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Email is already registered.')
    expect(screen.getByRole('heading', { name: 'Create an account' })).toBeInTheDocument()
  })

  it('shows rate-limit and network feedback', async () => {
    signUpMock.mockRejectedValueOnce(new ApiError(429, ['Too many requests']))
    const { user } = renderApp('/signup')
    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Name'), 'Ada Lovelace')
    await user.type(screen.getByLabelText('Password'), 'Password1!')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts. Wait a moment and try again.')

    signUpMock.mockRejectedValueOnce(new ApiError(0, ['Unable to reach the server.'], true))
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Unable to reach the server. Check your connection and try again.',
      )
    })
  })
})

describe('signin page', () => {
  beforeEach(() => {
    signUpMock.mockReset()
    signInMock.mockReset()
    getCurrentUserMock.mockReset()
    getCurrentUserMock.mockResolvedValue(profile)
  })

  it('renders the signin form', async () => {
    renderApp('/signin')

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'email')
    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'current-password')
    expect(screen.queryByRole('list', { name: 'Password requirements' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/signup')
  })

  it('signs in with a simple password and opens the application', async () => {
    signInMock.mockResolvedValue({
      accessToken: 'example.not.a-real-token',
      user: profile,
    })
    const { user, client } = renderApp('/signin')

    await user.type(screen.getByLabelText('Email'), '  Ada@Example.com ')
    await user.type(screen.getByLabelText('Password'), 'short')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('heading', { name: 'Welcome to the application.' })).toBeInTheDocument()
    expect(signInMock).toHaveBeenCalledWith({ email: 'ada@example.com', password: 'short' })
    await waitFor(() => {
      expect(client.getMutationCache().getAll().every((mutation) => mutation.state.variables === undefined)).toBe(true)
    })
  })

  it('shows a generic error for invalid credentials and drops the password from the mutation cache', async () => {
    signInMock.mockRejectedValue(new ApiError(401, ['Invalid email or password']))
    const { user, client } = renderApp('/signin')

    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.')
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    await waitFor(() => {
      expect(client.getMutationCache().getAll().every((mutation) => mutation.state.variables === undefined)).toBe(true)
    })
  })

  it('disables submission while signin is pending', async () => {
    let resolveSignIn: (value: { accessToken: string; user: User }) => void = () => undefined
    signInMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSignIn = resolve
        }),
    )
    const { user } = renderApp('/signin')

    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Password'), 'short')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('button', { name: 'Signing in...' })).toBeDisabled()
    expect(screen.getByLabelText('Email')).toBeDisabled()
    expect(screen.getByLabelText('Password')).toBeDisabled()

    resolveSignIn({ accessToken: 'example.not.a-real-token', user: profile })
    expect(await screen.findByRole('heading', { name: 'Welcome to the application.' })).toBeInTheDocument()
  })
})
