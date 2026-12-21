import { api } from './api'
import type { MatchRequest, MatchResult } from '@/types/match'

export const matchService = {
  /** Deterministic server-side lookup. The browser never decides a record. */
  async match(body: MatchRequest): Promise<MatchResult> {
    const { data } = await api.post<MatchResult>('/match', body)
    return data
  },
}
