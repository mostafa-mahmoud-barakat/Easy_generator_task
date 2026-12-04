import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, getAccessToken, setAccessToken, setUnauthorizedHandler } from '@/api/client'
import { signIn, signOut, signUp } from '@/features/auth/auth.service'
import { getCurrentUser } from '@/features/user/user.service'
import { authorizationHeader, installAdapter, installNetworkFailure } from '@/test/install-adapter'

const user = {
  id: '507f1f77bcf86cd799439011',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
}

describe('auth and user services', () => {
  afterEach(() => {
    api.defaults.adapter = undefined
  })

  it('posts signup and returns the user without the password hash', async () => {
    setAccessToken('existing-token')
    let authorization: string | undefined
    installAdapter(201, user, (config) => {
      authorization = authorizationHeader(config)
      expect(config.url).toBe('/auth/signup')
      const body: unknown =
        typeof config.data === 'string' ? JSON.parse(config.data) : config.data
      expect(body).toEqual({
        email: 'ada@example.com',
        name: 'Ada Lovelace',
        password: 'Password1!',
      })
    })

    await expect(
      signUp({
        email: 'ada@example.com',
        name: 'Ada Lovelace',
        password: 'Password1!',
      }),
    ).resolves.toEqual(user)
    expect(authorization).toBeUndefined()
  })

  it('posts signin and returns the token and user', async () => {
    installAdapter(200, { accessToken: 'example.not.a-real-token', user })

    await expect(
      signIn({ email: 'ada@example.com', password: 'Password1!' }),
    ).resolves.toEqual({
      accessToken: 'example.not.a-real-token',
      user,
    })
  })

  it('does not clear the session when signin is rejected', async () => {
    setAccessToken('existing-token')
    const onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)
    installAdapter(401, { message: 'Invalid email or password' })

    await expect(
      signIn({ email: 'ada@example.com', password: 'wrong-password' }),
    ).rejects.toMatchObject({
      status: 401,
      messages: ['Invalid email or password'],
    })
    expect(onUnauthorized).not.toHaveBeenCalled()
    expect(getAccessToken()).toBe('existing-token')
  })

  it('posts logout with the bearer token and an empty body', async () => {
    setAccessToken('existing-token')
    let authorization: string | undefined
    let body: unknown
    installAdapter(204, undefined, (config) => {
      authorization = authorizationHeader(config)
      body = config.data
      expect(config.url).toBe('/auth/logout')
      expect(config.method).toBe('post')
    })

    await expect(signOut()).resolves.toBeUndefined()
    expect(authorization).toBe('Bearer existing-token')
    expect(body).toBeUndefined()
    expect(getAccessToken()).toBe('existing-token')
  })

  it('sends the bearer token and clears the session when the profile is unauthorized', async () => {
    setAccessToken('existing-token')
    const onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)
    let authorization: string | undefined
    installAdapter(401, { message: 'Authentication required' }, (config) => {
      authorization = authorizationHeader(config)
      expect(config.url).toBe('/auth/me')
    })

    await expect(getCurrentUser()).rejects.toMatchObject({
      status: 401,
      messages: ['Authentication required'],
    })
    expect(authorization).toBe('Bearer existing-token')
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('returns a network error without an HTTP status', async () => {
    installNetworkFailure()

    await expect(
      signIn({ email: 'ada@example.com', password: 'Password1!' }),
    ).rejects.toMatchObject({
      isNetworkError: true,
      status: 0,
    })
  })
})
