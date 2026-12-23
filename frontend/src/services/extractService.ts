import { api } from './api'

export const extractService = {
  /**
   * Assisted reading, by the team's AI service behind our backend. Callers must
   * treat any failure as "ask every question" and keep the citizen's text.
   * Waits longer than other calls, and longer than the backend waits for the AI (25 s).
   */
  async extract(text: string): Promise<unknown> {
    const { data } = await api.post<unknown>('/extract', { text }, { timeout: 30_000 })
    return data
  },
}
