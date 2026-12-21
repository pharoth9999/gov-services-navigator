import { normalizeKhmerDigits } from './khmer-digits.js';
import { parseDraft } from './extract-draft.js';

const khans = new Set(['1204']);
const good = {
  khan_code: '1204',
  action: 'new_build',
  home_type: 'flat',
  residential_only: null,
  area_m2: 90,
  area_basis: 'plot',
  storeys: null,
  basement: null,
};

describe('normalizeKhmerDigits', () => {
  it('converts Khmer digits and leaves other text alone', () => {
    expect(normalizeKhmerDigits('ដីទំហំ ៩០ ម៉ែត្រការ៉េ')).toBe('ដីទំហំ 90 ម៉ែត្រការ៉េ');
    expect(normalizeKhmerDigits('១២៣៤៥៦៧៨៩០')).toBe('1234567890');
  });
});

describe('parseDraft', () => {
  it('accepts the brief example draft for the 90 m² plot', () => {
    expect(parseDraft(good, khans)).toEqual(good);
  });

  it('rejects extra fields such as a record ID', () => {
    expect(parseDraft({ ...good, odc_id: 191 }, khans)).toBeNull();
  });

  it('rejects missing keys, unknown values and malformed input', () => {
    const { basement: _omit, ...missing } = good;
    for (const bad of [missing, { ...good, action: 'fence' }, { ...good, khan_code: '9999' }, { ...good, area_m2: -1 }, { ...good, storeys: 1.5 }, 'text', null, []]) {
      expect(parseDraft(bad, khans)).toBeNull();
    }
  });
});
