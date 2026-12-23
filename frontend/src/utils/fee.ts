// ODC's 2020 service fee in words, for the result page and the copied text alike.
// Both amounts are shown: the page never decides whether a khan counts as "in town".
// Never a current or official price: the page always adds result.feeNote.
import type { Lang } from '@/types/common'
import type { RecordFee } from '@/types/match'
import type { Translate } from '@/utils/brief'

/** 500000 → "500,000"; in Khmer "500 000", as ODC writes it (t() then turns the digits Khmer). */
export function riel(amount: number, lang: Lang): string {
  const grouped = amount.toLocaleString('en-US')
  return lang === 'km' ? grouped.replace(/,/g, ' ') : grouped
}

/** The fee as one or two lines. null: withheld, so the office is asked instead. */
export function feeLines(fee: RecordFee | null, t: Translate, lang: Lang): string[] {
  if (!fee) return [t('result.feeWithheld')]
  if (fee.kind === 'riel')
    return [
      t('result.feeInTown', { amount: riel(fee.in_town_khr, lang) }),
      t('result.feeOutOfTown', { amount: riel(fee.out_of_town_khr, lang) }),
    ]
  return [t('result.feePercent', { percent: fee.percent })]
}
