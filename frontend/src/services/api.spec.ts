import { describe, expect, it } from 'vitest'
import { AxiosError, AxiosHeaders } from 'axios'
import { toApiError } from './api'

const withStatus = (status: number) =>
  new AxiosError('x', 'ERR', undefined, undefined, {
    status, statusText: '', data: { message: 'raw backend text' }, headers: {}, config: { headers: new AxiosHeaders() },
  })

describe('toApiError', () => {
  it('maps statuses to kinds and drops backend text', () => {
    expect(toApiError(withStatus(503))).toEqual({ kind: 'unavailable', status: 503 })
    expect(toApiError(withStatus(400))).toEqual({ kind: 'bad_request', status: 400 })
    expect(toApiError(withStatus(429))).toEqual({ kind: 'rate_limited', status: 429 })
    expect(toApiError(withStatus(500))).toEqual({ kind: 'server', status: 500 })
  })
  it('treats missing responses and unknown throws as network errors', () => {
    expect(toApiError(new AxiosError('down', 'ERR_NETWORK'))).toEqual({ kind: 'network', status: null })
    expect(toApiError(new AxiosError('slow', 'ECONNABORTED'))).toEqual({ kind: 'timeout', status: null })
    expect(toApiError(new Error('?'))).toEqual({ kind: 'network', status: null })
  })
})
