// Plain-text and display helpers for a result: the guided form's and the brief after the chat. Pure functions.
import type { Lang } from '@/types/common'
import type { MatchedRecord, RecordDocument } from '@/types/match'
import type { Reference } from '@/types/reference'
import type { FactLine, QuestionGroup, Translate } from '@/utils/brief'
import { localDigits } from '@/utils/digits'

export type Office = Reference['khans'][number]['office']

export function officeMapUrl(office: Office): string | null {
  return office && office.lat !== null && office.lng !== null
    ? `https://www.google.com/maps/search/?api=1&query=${office.lat},${office.lng}`
    : null
}

export const documentKey = (recordId: number, index: number) => `${recordId}:${index}`

export interface ResultStep {
  key: string
  title: string
  reason: string
  matches: boolean
  serviceLabel: string
  recordId: number
  documents: RecordDocument[] | null
  topics: MatchedRecord['topics']
}

/** The matched record first, then the related services in the server's order. */
export function resultSteps(m: MatchedRecord, t: Translate, lang: Lang): ResultStep[] {
  return [
    {
      key: m.action,
      title: t(`guided.step.${m.action}`),
      reason: t('guided.matchReason', { home: m.home_type_label[lang], min: m.min_exclusive_m2, max: m.max_inclusive_m2 }),
      matches: true,
      serviceLabel: m.service_label[lang],
      recordId: m.odc_id,
      documents: m.documents,
      topics: m.topics,
    },
    ...m.related.map((r) => ({
      key: r.service,
      title: t(`guided.step.${r.service}`),
      reason: t('guided.relatedReason'),
      matches: false,
      serviceLabel: r.service_label[lang],
      recordId: r.odc_id,
      documents: r.documents,
      topics: r.topics,
    })),
  ]
}

/** Name, address, phones and hours of the khan's office, or what ODC does not have. */
export function officeLines(khan: Reference['khans'][number], t: Translate, lang: Lang): string[] {
  const o = khan.office
  return [
    t('guided.office.name', { khan: khan[lang] }),
    ...(o ? [o.address[lang], ...o.phones] : []),
    ...(o?.hours ? [t('guided.office.hours', { hours: o.hours[lang] })] : []),
    t(!o ? 'guided.office.none' : o.phones.length ? 'guided.office.age' : 'guided.office.ageNoPhone'),
  ]
}

export interface SummaryInput {
  title: string
  /** The citizen's own words, when they wrote any. */
  description: string
  record: MatchedRecord | null
  /** Why there is no record; empty with a match. */
  status: string[]
  facts: FactLine[]
  groups: QuestionGroup[]
  /** Where to go, already in the right language. */
  office: string[]
  /** Source notes a citizen may read. */
  notes: string[]
  directoryUrl: string | undefined
  /** Data credit and who made this. */
  credits: string[]
  have: readonly string[]
  t: Translate
  lang: Lang
}

/** What "Copy summary" shows and puts on the clipboard: the same content as the screen. */
export function guidedSummary(input: SummaryInput): string {
  const { title, description, record, status, facts, groups, office, notes, directoryUrl, credits, have, t, lang } = input
  const directory = directoryUrl && `${t('brief.directory')}: ${directoryUrl}`
  const steps = record
    ? resultSteps(record, t, lang).flatMap((s, i) => [
        '',
        `${i + 1}. ${s.title} (${t(s.matches ? 'guided.matches' : 'guided.mayApply')})`,
        s.reason,
        `${t('guided.service')}: ${s.serviceLabel}`,
        `${t('guided.fee')}: ${t('guided.askOffice')}`,
        `${t('guided.time')}: ${t('guided.askOffice')}`,
        `${t('guided.source')}: ${t('guided.record', { year: record.odc_year, id: s.recordId })}`,
        t(s.documents ? 'guided.documents' : 'guided.noDocuments', { n: (s.documents ?? s.topics).length }),
        ...(s.documents ?? s.topics).map((d, n) => `${have.includes(documentKey(s.recordId, n)) ? '[x]' : '[ ]'} ${d[lang]}`),
        s.documents ? t('guided.documentsWho') : t('guided.noDocumentsNote'),
      ])
    : []
  const questions = record
    ? ['', t('brief.questions'), `- ${record.office_question[lang]}`, `- ${record.common_office_question[lang]}`]
    : groups.flatMap((g) => ['', t(`answerer.${g.who}`), ...g.questions.map((q) => `- ${q}`)])
  return [
    title,
    ...(record ? [record.notice[lang]] : status),
    ...(description ? ['', description] : []),
    ...(facts.length ? ['', t(record ? 'brief.confirmedFacts' : 'brief.knownFacts')] : []),
    ...facts.map((f) => `- ${f.label}: ${f.value}${f.note ? ` (${f.note})` : ''}`),
    ...(office.length ? ['', t('guided.office.title'), ...office] : []),
    ...(directory ? [directory] : []),
    ...(record?.related.length ? ['', t('guided.order')] : []),
    ...steps,
    ...(notes.length ? ['', ...notes] : []),
    ...questions,
    '',
    ...credits,
  ]
    // The citizen's own words and web addresses stay exactly as they are.
    .map((line) => (line === description || line === directory ? line : localDigits(line, lang)))
    .join('\n')
}
