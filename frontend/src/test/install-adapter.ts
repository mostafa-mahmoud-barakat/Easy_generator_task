import {
  AxiosError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { api } from '@/api/client'

export function installAdapter(
  status: number,
  data: unknown,
  onConfig?: (config: InternalAxiosRequestConfig) => void,
): void {
  const adapter: AxiosAdapter = (config) => {
    onConfig?.(config)
    const response = {
      data,
      status,
      statusText: String(status),
      headers: {},
      config,
    } as AxiosResponse

    if (status >= 200 && status < 300) {
      return Promise.resolve(response)
    }

    return Promise.reject(
      new AxiosError(
        'Request failed',
        AxiosError.ERR_BAD_REQUEST,
        config,
        null,
        response,
      ),
    )
  }

  api.defaults.adapter = adapter
}

export function installNetworkFailure(): void {
  api.defaults.adapter = () =>
    Promise.reject(new AxiosError('Network Error', AxiosError.ERR_NETWORK))
}

export function authorizationHeader(
  config: InternalAxiosRequestConfig,
): string | undefined {
  const value = config.headers.get('Authorization')
  return typeof value === 'string' ? value : undefined
}
