// Plain-text and display helpers for the guided form's result. Pure functions.
import type { Lang } from '@/types/common'
import type { MatchedRecord, RecordDocument } from '@/types/match'
import type { Reference } from '@/types/reference'
import type { FactLine, QuestionGroup, Translate } from '@/utils/brief'

export type Office = Reference['khans'][number]['office']

export function officeMapUrl(office: Office): string | null {
  return office && office.lat !== null && office.lng !== null
    ? `https://www.google.com/maps/search/?api=1&query=${office.lat},${office.lng}`
    : null
}

export const documentKey = (recordId: number, index: number) => `${recordId}:${index}`

export function copiesLabel(copies: RecordDocument['copies'], t: Translate): string {
  if (copies === null) return t('guided.copiesUnknown')
  return copies === 1 ? t('guided.copy') : t('guided.copies', { n: copies })
}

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

export interface SummaryInput {
  record: MatchedRecord | null
  /** Why there is no record; empty with a match. */
  status: string[]
  facts: FactLine[]
  groups: QuestionGroup[]
  /** Address and phones of the khan's office, already in the right language. */
  office: string[]
  have: readonly string[]
  t: Translate
  lang: Lang
}

/** What "Copy summary" puts on the clipboard: the same content as the screen. */
export function guidedSummary({ record, status, facts, groups, office, have, t, lang }: SummaryInput): string {
  const steps = record
    ? resultSteps(record, t, lang).flatMap((s, i) => [
        '',
        `${i + 1}. ${s.title} (${t(s.matches ? 'guided.matches' : 'guided.mayApply')})`,
        s.reason,
        `${t('guided.source')}: ${t('guided.record', { year: record.odc_year, id: s.recordId })}`,
        `${t('guided.fee')}: ${t('guided.askOffice')}`,
        `${t('guided.time')}: ${t('guided.askOffice')}`,
        t(s.documents ? 'guided.documents' : 'guided.noDocuments', { n: (s.documents ?? s.topics).length }),
        ...(s.documents ?? s.topics).map((d, n) => {
          const copies = s.documents ? ` (${copiesLabel(s.documents[n].copies, t)})` : ''
          return `${have.includes(documentKey(s.recordId, n)) ? '[x]' : '[ ]'} ${d[lang]}${copies}`
        }),
      ])
    : []
  const questions = record
    ? ['', t('brief.questions'), `- ${record.office_question[lang]}`, `- ${record.common_office_question[lang]}`]
    : groups.flatMap((g) => ['', t(`answerer.${g.who}`), ...g.questions.map((q) => `- ${q}`)])
  return [
    record ? t('guided.resultTitle') : t('brief.questionsHeading'),
    ...(record ? [record.notice[lang]] : status),
    '',
    t('guided.yourAnswers'),
    ...facts.map((f) => `- ${f.label}: ${f.value}`),
    ...(office.length ? ['', t('guided.office.title'), ...office] : []),
    ...(steps.length > 1 && record?.related.length ? ['', t('guided.order')] : []),
    ...steps,
    ...questions,
  ].join('\n')
}
