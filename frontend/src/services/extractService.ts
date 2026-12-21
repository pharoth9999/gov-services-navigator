import { api } from './api'

export const extractService = {
  /**
   * Assisted reading. The backend is a stub that answers 503 today, so callers
   * must treat any failure as "use the guided form" and keep the citizen's text.
   */
  async extract(text: string): Promise<unknown> {
    const { data } = await api.post<unknown>('/extract', { text })
    return data
  },
}
