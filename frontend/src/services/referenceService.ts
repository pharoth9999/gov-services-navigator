import { api } from './api'
import type { Reference } from '@/types/reference'

export const referenceService = {
  async get(): Promise<Reference> {
    const { data } = await api.get<Reference>('/reference')
    return data
  },
}
