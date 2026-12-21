/** Normalised API failure. `kind` maps to the `errors.*` i18n keys; raw backend text is never shown. */
export type ApiErrorKind = 'network' | 'timeout' | 'bad_request' | 'unavailable' | 'rate_limited' | 'server'

export interface ApiError {
  kind: ApiErrorKind
  status: number | null
}
