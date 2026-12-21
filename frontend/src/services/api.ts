import axios, { isAxiosError } from 'axios'
import type { ApiError } from '@/types/api'

/**
 * The only axios instance in the app. Do not create another or add
 * interceptors elsewhere. Services call `api`; views call services.
 */
export const api = axios.create({
  baseURL: (import.meta.env.VITE_API_BASE ?? '') + '/api',
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
})

/** Turns any thrown value into an ApiError. Show `t('errors.' + kind)`, never the backend message. */
export function toApiError(error: unknown): ApiError {
  if (isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') return { kind: 'timeout', status: null }
    const status = error.response?.status ?? null
    if (status === null) return { kind: 'network', status }
    if (status === 429) return { kind: 'rate_limited', status }
    if (status === 503) return { kind: 'unavailable', status }
    if (status >= 400 && status < 500) return { kind: 'bad_request', status }
    return { kind: 'server', status }
  }
  return { kind: 'network', status: null }
}
