// Plain-text and display helpers for a result. Pure functions.
import type { Bilingual, Lang } from '@/types/common'
import type { Facts, MatchedRecord, RecordDocument } from '@/types/match'
import type { Reference } from '@/types/reference'
import { storeysLabel, type FactLine, type QuestionGroup, type Translate } from '@/utils/brief'
import { localDigits } from '@/utils/digits'
import { feeLines } from '@/utils/fee'

export type Office = Reference['khans'][number]['office']

export function officeMapUrl(office: Office): string | null {
  return office && office.lat !== null && office.lng !== null
    ? `https://www.google.com/maps/search/?api=1&query=${office.lat},${office.lng}`
    : null
}

export const documentKey = (recordId: number, index: number) => `${recordId}:${index}`

/** What to ask the officer about a match. The answers are never shown here: our data on them is old. */
export const MATCH_QUESTIONS = ['result.askWhere', 'result.askFee', 'result.askDays'] as const

/** "Row house, 2 floors in Tuol Kouk Khan / Total floor area 150 m²" */
export function resultSubtitle(record: MatchedRecord, facts: Facts, t: Translate, lang: Lang): string {
  const label = record.home_type_label[lang]
  const home = facts.storeys === null ? label : t('result.homeStoreys', { home: label, storeys: storeysLabel(facts.storeys, t) })
  return `${t('result.place', { home, khan: record.khan[lang] })} / ${record.area_range ? t('facts.areaRange', { min: record.area_range.min_exclusive_m2, max: record.area_range.max_inclusive_m2 }) : t('result.area', { area: record.total_m2 ?? '' })}`
}

/** Name, address, phones and hours of the khan's office, or what ODC does not have. */
export function officeLines(khan: Reference['khans'][number], t: Translate, lang: Lang): string[] {
  const o = khan.office
  return [
    t('office.name', { khan: khan[lang] }),
    ...(o ? [o.address[lang], ...o.phones] : []),
    ...(o?.hours ? [t('office.hours', { hours: o.hours[lang] })] : []),
    t(!o ? 'office.none' : o.phones.length ? 'office.age' : 'office.ageNoPhone'),
  ]
}

export interface SummaryInput {
  title: string
  /** The citizen's own words, when they wrote any. */
  description: string
  record: MatchedRecord | null
  /** Under the title: the source of a match, or why there is none. */
  status: string[]
  facts: FactLine[]
  groups: QuestionGroup[]
  /** Where to go, already in the right language. */
  office: string[]
  /** Source notes a citizen may read. */
  notes: string[]
  directoryUrl: string | undefined
  officialUrl: string | undefined
  /** Data credit and who made this. */
  credits: string[]
  have: readonly string[]
  t: Translate
  lang: Lang
}

/** What "Copy" shows and puts on the clipboard: the same content as the screen. */
export function guidedSummary(input: SummaryInput): string {
  const { title, description, record, status, facts, groups, office, notes, directoryUrl, officialUrl, credits, have, t, lang } = input
  const directory = directoryUrl && `${t('brief.directory')}: ${directoryUrl}`
  const official = officialUrl && `${t('result.officialServices')}: ${officialUrl}`
  const papers = (id: number, documents: RecordDocument[] | null, topics: Bilingual[], short = false) => [
    ...(documents ?? topics).map((d, n) => {
      const copies = 'copies' in d && typeof d.copies === 'number' ? ` ×${d.copies}` : ''
      return `${have.includes(documentKey(id, n)) ? '[x]' : '[ ]'} ${d[lang]}${copies}`
    }),
    ...(short && documents ? [] : [t(documents ? 'result.papersWho' : 'result.noPapers')]),
    ...(documents?.some((d) => typeof d.copies === 'number') ? [t('result.copiesNote')] : []),
  ]
  const related = record?.related ?? []
  return [
    title,
    ...status,
    ...(description ? ['', description] : []),
    ...(facts.length ? ['', t(record ? 'summary.heading' : 'brief.knownFacts')] : []),
    ...facts.map((f) => `- ${f.label}: ${f.value}${f.note ? ` (${f.note})` : ''}`),
    ...(record ? ['', t('result.papers'), t('result.papersConfirm'), ...papers(record.odc_id, record.documents, record.topics), ...notes] : []),
    ...(record ? ['', t('result.fee'), ...feeLines(record.fee, t, lang).map((l) => `- ${l}`), t('result.feeNote')] : []),
    ...(record
      ? ['', t('result.questions'), ...MATCH_QUESTIONS.map((q) => `- ${t(q)}`)]
      : groups.flatMap((g) => ['', t(g.who === 'office' ? 'result.questions' : `answerer.${g.who}`), ...g.questions.map((q) => `- ${q}`)])),
    ...(office.length ? ['', t('office.title'), ...office] : []),
    ...(directory ? [directory] : []),
    ...(official ? [official, t('result.officialServicesNote')] : []),
    t('result.contactFirst'),
    ...(related.length ? ['', t('result.related'), t('result.relatedNote')] : []),
    ...related.flatMap((r) => [
      '',
      `${r.service_label[lang]} (${t('result.record', { year: record!.odc_year, id: r.odc_id })})`,
      `${t('result.fee')}: ${feeLines(r.fee, t, lang).join(' · ')}`,
      ...papers(r.odc_id, r.documents, r.topics, true),
    ]),
    '',
    ...credits,
  ]
    // The citizen's own words and web addresses stay exactly as they are.
    .map((line) => (line === description || line === directory || line === official ? line : localDigits(line, lang)))
    .join('\n')
}
