// The chat asks for missing facts one at a time, in this fixed order.
// Pure: given the facts and the steps already answered, which question is next.
// "I don't know" counts as answered and leaves the fact unknown (never guessed).
import type { Facts } from '@/types/match'

export const CHAT_STEPS = [
  'khan_code',
  'action',
  'home_type',
  'one_building',
  'residential_only',
  'area_m2', // no area yet: ask the total floor area
  'area_basis', // a number with no basis: ask what it measures
  'area_total', // only a plot or one-floor figure: ask for the total too
  'storeys',
  'basement',
] as const
export type ChatStep = (typeof CHAT_STEPS)[number]

/** Does this step still need an answer, judging by the facts alone? */
export function stepNeeded(step: ChatStep, f: Facts): boolean {
  switch (step) {
    case 'khan_code':
      return f.khan_code == null || f.khan_code === 'unsure'
    case 'area_m2':
      return f.area_m2 == null
    case 'area_basis':
      return f.area_m2 != null && f.area_basis === 'unknown'
    case 'area_total':
      return f.area_m2 != null && (f.area_basis === 'plot' || f.area_basis === 'single_floor')
    default:
      return f[step] == null
  }
}

export function nextStep(f: Facts, answered: ReadonlySet<ChatStep>): ChatStep | null {
  return CHAT_STEPS.find((s) => !answered.has(s) && stepNeeded(s, f)) ?? null
}
