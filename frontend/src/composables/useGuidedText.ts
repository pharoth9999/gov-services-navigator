// Text for the guided form and the brief: like useI18n, but numbers read in Khmer digits when the page is in Khmer.
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Lang } from '@/types/common'
import type { Translate } from '@/utils/brief'
import { localDigits } from '@/utils/digits'

export function useGuidedText() {
  const { t: raw, te, locale } = useI18n()
  const lang = computed(() => locale.value as Lang)
  /** For text that comes from the API or was built elsewhere. */
  const digits = (text: string | number) => localDigits(String(text), lang.value)
  const t: Translate = (key, named) => digits(named ? raw(key, named) : raw(key))
  return { t, te, lang, digits }
}
