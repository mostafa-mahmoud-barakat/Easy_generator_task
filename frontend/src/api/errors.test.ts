import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it } from 'vitest'
import { ApiError, toApiError } from './errors.ts'

function config(): InternalAxiosRequestConfig {
  return { headers: new AxiosHeaders() } as InternalAxiosRequestConfig
}

function httpError(status: number, data: unknown): AxiosError {
  return new AxiosError('Request failed', AxiosError.ERR_BAD_REQUEST, config(), null, {
    data,
    status,
    statusText: String(status),
    headers: {},
    config: config(),
  })
}

describe('toApiError', () => {
  it('keeps a string message and a message array', () => {
    const invalid = toApiError(
      httpError(400, {
        statusCode: 400,
        message: ['email must be an email', 'name must be longer'],
        error: 'Bad Request',
      }),
    )
    const conflict = toApiError(
      httpError(409, {
        statusCode: 409,
        message: 'Email is already registered',
        error: 'Conflict',
      }),
    )

    expect(invalid).toMatchObject({
      status: 400,
      messages: ['email must be an email', 'name must be longer'],
    })
    expect(conflict).toBeInstanceOf(ApiError)
    expect(conflict.messages).toEqual(['Email is already registered'])
  })

  it('maps authentication, rate limit, and server failures', () => {
    expect(toApiError(httpError(401, { message: 'Invalid email or password' })).status).toBe(
      401,
    )
    expect(toApiError(httpError(429, {})).messages).toEqual(['Too many requests.'])
    expect(toApiError(httpError(500, { message: 'Internal server error' })).messages).toEqual([
      'Internal server error',
    ])
  })

  it('maps a missing response to a network error', () => {
    const error = toApiError(new AxiosError('Network Error', AxiosError.ERR_NETWORK))

    expect(error.isNetworkError).toBe(true)
    expect(error.status).toBe(0)
    expect(error.messages).toEqual(['Unable to reach the server.'])
  })

  it('ignores non-string validation entries', () => {
    const error = toApiError(httpError(400, { message: ['email must be an email', 12, null] }))

    expect(error.messages).toEqual(['email must be an email'])
  })
})
