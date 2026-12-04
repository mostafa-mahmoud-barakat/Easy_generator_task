import { describe, expect, it, vi } from 'vitest'

describe('access token persistence', () => {
  it('restores the token from sessionStorage after a reload', async () => {
    const first = await import('@/api/client')
    first.setAccessToken('persisted-token')
    expect(sessionStorage.getItem('accessToken')).toBe('persisted-token')

    vi.resetModules()
    const reloaded = await import('@/api/client')

    expect(reloaded.getAccessToken).not.toBe(first.getAccessToken)
    expect(reloaded.getAccessToken()).toBe('persisted-token')
    reloaded.setAccessToken(null)
  })
})
