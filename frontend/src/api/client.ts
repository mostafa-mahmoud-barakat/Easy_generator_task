import axios, { type InternalAxiosRequestConfig } from 'axios'
import { toApiError } from '@/api/errors'

const REQUEST_TIMEOUT_MS = 15_000

declare module 'axios' {
  export interface AxiosRequestConfig {
    attachAuth?: boolean
  }
}

const ACCESS_TOKEN_KEY = 'accessToken'

function readSessionToken(): string | null {
  try {
    return sessionStorage.getItem(ACCESS_TOKEN_KEY)
  } catch {
    return null
  }
}

function writeSessionToken(token: string | null): void {
  try {
    if (token === null) {
      sessionStorage.removeItem(ACCESS_TOKEN_KEY)
    } else {
      sessionStorage.setItem(ACCESS_TOKEN_KEY, token)
    }
  } catch {
    return
  }
}

let accessToken: string | null = null
let unauthorizedHandler: (() => void) | null = null

export function getAccessToken(): string | null {
  if (accessToken !== null) {
    return accessToken
  }

  accessToken = readSessionToken()
  return accessToken
}

export function setAccessToken(token: string | null): void {
  accessToken = token
  writeSessionToken(token)
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler
}

function readBaseUrl(): string {
  const value = import.meta.env.VITE_API_BASE_URL
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error('VITE_API_BASE_URL is not set')
  }

  return value.replace(/\/$/, '')
}

export const api = axios.create({
  baseURL: readBaseUrl(),
  timeout: REQUEST_TIMEOUT_MS,
})

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (config.attachAuth && accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`)
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isCancel(error)) {
      return Promise.reject(error)
    }

    const apiError = toApiError(error)
    if (
      axios.isAxiosError(error) &&
      apiError.status === 401 &&
      error.config?.attachAuth === true
    ) {
      unauthorizedHandler?.()
    }

    return Promise.reject(apiError)
  },
)
