import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { evaluateMatch, type MatchInput } from './matcher.js';
import type { Dataset } from '../reference/dataset.types.js';
import { validateDataset } from '../reference/dataset.validate.js';

const DATA_PATH = resolve(import.meta.dirname, '../../../data/F5_Construction_Data.json');
const dataset: Dataset = JSON.parse(readFileSync(DATA_PATH, 'utf8'));

// Brief baseline: confirmed residential row house, Tuol Kouk, new build,
// 150 m² total, two storeys including ground, no basement.
const baseline: MatchInput = {
  one_building: true,
  khan_code: '1204',
  action: 'new_build',
  home_type: 'flat',
  residential_only: true,
  area_m2: 150,
  area_basis: 'total',
  storeys: 2,
  basement: false,
  confirmed: true,
};

const idFor = (patch: MatchInput, data: Dataset | null = dataset) => {
  const r = evaluateMatch({ ...baseline, ...patch }, data);
  return r.status === 'matched' ? r.record.odc_id : r.status;
};

describe('dataset integrity', () => {
  it('passes the brief checks (60 unique rows, 5 contiguous bands each, 14 khans)', () => {
    expect(validateDataset(dataset)).toEqual([]);
  });

  it('flags a duplicated row', () => {
    const broken = { ...dataset, records: [...dataset.records.slice(1), dataset.records[1]] };
    expect(validateDataset(broken).length).toBeGreaterThan(0);
  });
});

describe('evaluateMatch: matching table', () => {
  it('T01 baseline returns 191 with bounds 100 < x <= 200', () => {
    const r = evaluateMatch(baseline, dataset);
    expect(r.status).toBe('matched');
    if (r.status !== 'matched') return;
    expect(r.record).toMatchObject({
      odc_id: 191,
      odc_year: 2020,
      action: 'new_build',
      min_exclusive_m2: 100,
      max_inclusive_m2: 200,
      total_m2: 150,
    });
    expect(r.record.notice.en).toContain('Historical ODC match (2020)');
    expect(r.record.topics).toHaveLength(4);
  });

  it('T02 site opening returns 154', () => {
    expect(idFor({ action: 'site_opening' })).toBe(154);
  });

  it('T03 repair, extension and demolition each return 176 and keep the exact action', () => {
    for (const action of ['repair', 'extension', 'demolition']) {
      const r = evaluateMatch({ ...baseline, action }, dataset);
      expect(r.status).toBe('matched');
      if (r.status === 'matched') {
        expect(r.record.odc_id).toBe(176);
        expect(r.record.action).toBe(action);
        expect(r.record.service).toBe('existing_work');
      }
    }
  });

  it('T04 site closing returns 123', () => {
    expect(idFor({ action: 'site_closing' })).toBe(123);
  });

  it('T05 band boundaries are exclusive on the left and inclusive on the right', () => {
    const totals = [0.1, 100, 100.1, 200, 200.1, 300, 300.1, 400, 400.1, 500];
    const expected = [190, 190, 191, 191, 192, 192, 193, 193, 194, 194];
    expect(totals.map((area_m2) => idFor({ area_m2 }))).toEqual(expected);
  });

  it('T06 zero, negative, non-numeric, infinite or missing totals never match', () => {
    for (const area_m2 of [0, -5, '150', Number.POSITIVE_INFINITY, Number.NaN, undefined, null]) {
      const r = evaluateMatch({ ...baseline, area_m2 }, dataset);
      expect(r.status).toBe('needs_clarification');
    }
  });

  it('T07 confirmed totals above 500 are outside scope, never clamped', () => {
    for (const area_m2 of [500.1, 520]) {
      const r = evaluateMatch({ ...baseline, area_m2 }, dataset);
      expect(r).toEqual({ status: 'outside_scope', reasons: ['area_above_500'] });
    }
  });

  it('T08 new villa at 100 m² returns 169 (field match, no ID arithmetic)', () => {
    expect(idFor({ home_type: 'villa', area_m2: 100 })).toBe(169);
  });

  it('T09 existing masonry/wood repair at 450 m² returns 170 and keeps repair', () => {
    const r = evaluateMatch({ ...baseline, home_type: 'masonry_wood', action: 'repair', area_m2: 450 }, dataset);
    expect(r.status === 'matched' && r.record.odc_id).toBe(170);
    expect(r.status === 'matched' && r.record.action).toBe('repair');
  });

  it('T10 masonry/wood site opening at 100 m² returns 148 with the language discrepancy disclosed', () => {
    const r = evaluateMatch({ ...baseline, home_type: 'masonry_wood', action: 'site_opening', area_m2: 100 }, dataset);
    expect(r.status).toBe('matched');
    if (r.status !== 'matched') return;
    expect(r.record.odc_id).toBe(148);
    expect(r.record.source_notes.map((n) => n.flag)).toContain('english_intent_differs');
  });

  it('T11 new masonry/wood at 450 m² returns 189 and carries no fee or time', () => {
    const r = evaluateMatch({ ...baseline, home_type: 'masonry_wood', area_m2: 450 }, dataset);
    expect(r.status === 'matched' && r.record.odc_id).toBe(189);
    expect(JSON.stringify(r)).not.toMatch(/fee_|price|riel|duration|days"/i);
  });

  it('T12 unknown basement, storeys, khan or residential use each block the match', () => {
    const cases: Array<[MatchInput, string]> = [
      [{ basement: null }, 'basement'],
      [{ storeys: undefined }, 'storeys'],
      [{ khan_code: 'unsure' }, 'khan_code'],
      [{ residential_only: null }, 'residential_only'],
    ];
    for (const [patch, field] of cases) {
      const r = evaluateMatch({ ...baseline, ...patch }, dataset);
      expect(r.status).toBe('needs_clarification');
      if (r.status === 'needs_clarification') expect(r.fields).toContain(field);
    }
  });

  it('T13 confirmed exclusions return outside_scope with the reason', () => {
    const cases: Array<[MatchInput, string]> = [
      [{ basement: true }, 'basement'],
      [{ storeys: 5 }, 'too_many_storeys'],
      [{ residential_only: false }, 'not_residential_only'],
      [{ khan_code: 'outside_phnom_penh' }, 'outside_phnom_penh'],
      [{ home_type: 'other' }, 'unsupported_home_type'],
    ];
    for (const [patch, reason] of cases) {
      const r = evaluateMatch({ ...baseline, ...patch }, dataset);
      expect(r).toEqual({ status: 'outside_scope', reasons: [reason] });
    }
  });

  it('T14 more than one building is not combined', () => {
    const r = evaluateMatch({ ...baseline, one_building: false }, dataset);
    expect(r.status).toBe('needs_clarification');
  });

  it('T15 plot-only, unknown basis, single floor or unconfirmed summary returns no ID', () => {
    for (const patch of [
      { area_basis: 'plot', area_m2: 90 },
      { area_basis: 'unknown' },
      { area_basis: 'single_floor', area_m2: 75 },
      { confirmed: false },
      { area_basis: 'plot', area_m2: 600 },
    ]) {
      expect(idFor(patch)).toBe('needs_clarification');
    }
  });

  it('T16 the same facts in another khan give the same ID and update the khan', () => {
    const r = evaluateMatch({ ...baseline, khan_code: '1201' }, dataset);
    expect(r.status === 'matched' && r.record.odc_id).toBe(191);
    expect(r.status === 'matched' && r.record.khan.code).toBe('1201');
  });

  it('T17 a removed or duplicated row in a fixture gives no ID', () => {
    const removed = { ...dataset, records: dataset.records.filter((r) => r.odc_id !== 191) };
    const duplicated = { ...dataset, records: [...dataset.records, { ...dataset.records.find((r) => r.odc_id === 191)!, odc_id: 9999 }] };
    expect(evaluateMatch(baseline, removed)).toEqual({ status: 'unresolved', reason: 'no_row' });
    expect(evaluateMatch(baseline, duplicated)).toEqual({ status: 'unresolved', reason: 'multiple_rows' });
  });

  it('T24 no index available gives no ID', () => {
    expect(evaluateMatch(baseline, null)).toEqual({ status: 'unresolved', reason: 'index_unavailable' });
  });

  it('rejects fractional or zero storeys and unknown codes as invalid', () => {
    for (const patch of [{ storeys: 0 }, { storeys: 1.5 }, { khan_code: '9999' }, { action: 'fence' }, { home_type: 'house' }]) {
      const r = evaluateMatch({ ...baseline, ...patch }, dataset);
      expect(r.status).toBe('needs_clarification');
      if (r.status === 'needs_clarification') expect(r.invalid.length).toBe(1);
    }
  });

  it('every one of the 60 rows is reachable at both of its edges and nowhere else', () => {
    const groupFor: Record<string, string> = { new_build: 'new_build', site_opening: 'site_opening', existing_work: 'repair', site_closing: 'site_closing' };
    for (const row of dataset.records) {
      const patch = { action: groupFor[row.service], home_type: row.home_type };
      expect(idFor({ ...patch, area_m2: row.max_inclusive_m2 })).toBe(row.odc_id);
      expect(idFor({ ...patch, area_m2: row.min_exclusive_m2 + 0.01 })).toBe(row.odc_id);
    }
  });
});
