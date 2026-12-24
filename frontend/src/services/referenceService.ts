import { api } from './api'
import type { Reference } from '@/types/reference'

export const referenceService = {
  /**
   * The first call of every visit. The free host needs about a minute to wake the
   * API after a quiet spell, so this one waits longer than other calls.
   */
  async get(): Promise<Reference> {
    const { data } = await api.get<Reference>('/reference', { timeout: 90_000 })
    return data
  },
}
