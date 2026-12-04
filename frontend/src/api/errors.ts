import axios from 'axios'

export class ApiError extends Error {
  readonly status: number
  readonly messages: readonly string[]
  readonly isNetworkError: boolean

  constructor(
    status: number,
    messages: readonly string[],
    isNetworkError = false,
  ) {
    super(messages[0] ?? 'Request failed')
    this.name = 'ApiError'
    this.status = status
    this.messages = messages
    this.isNetworkError = isNetworkError
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

export function toApiError(error: unknown): ApiError {
  if (isApiError(error)) {
    return error
  }

  if (!axios.isAxiosError(error)) {
    return new ApiError(0, ['Request failed'])
  }

  if (!error.response) {
    const timedOut = error.code === 'ECONNABORTED'
    return new ApiError(
      0,
      [timedOut ? 'The request timed out.' : 'Unable to reach the server.'],
      true,
    )
  }

  const status = error.response.status
  const messages = readMessages(error.response.data)
  return new ApiError(status, messages.length > 0 ? messages : [fallbackMessage(status)])
}

function readMessages(data: unknown): string[] {
  if (!isRecord(data) || !('message' in data)) {
    return []
  }

  const message = data.message
  if (typeof message === 'string' && message.trim().length > 0) {
    return [message]
  }

  if (!Array.isArray(message)) {
    return []
  }

  return message.filter(
    (item): item is string => typeof item === 'string' && item.trim().length > 0,
  )
}

function fallbackMessage(status: number): string {
  switch (status) {
    case 400:
      return 'The request is invalid.'
    case 401:
      return 'Authentication failed.'
    case 409:
      return 'The request conflicts with existing data.'
    case 429:
      return 'Too many requests.'
    case 500:
      return 'The server could not complete the request.'
    default:
      return 'Request failed.'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
