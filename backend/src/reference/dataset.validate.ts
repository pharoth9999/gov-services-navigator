import {
  ACTIONS,
  HOME_TYPES,
  SERVICE_GROUPS,
  type Dataset,
} from './dataset.types.js';

/**
 * Integrity checks from the brief's acceptance section: 60 rows with unique
 * IDs, valid references, and exactly five contiguous bands (0, 500] per
 * service and home type. 14 khans with unique codes. Returns a list of
 * problems; an empty list means the dataset can be seeded.
 */
export function validateDataset(d: Dataset): string[] {
  const errors: string[] = [];
  if (!d || typeof d !== 'object') return ['dataset is not an object'];
  if (typeof d.version !== 'string' || !d.version) errors.push('missing version');

  for (const a of ACTIONS) {
    const group = d.actions?.[a];
    if (!group) errors.push(`action ${a} missing`);
    else if (!d.services?.[group]) errors.push(`action ${a} -> unknown service ${group}`);
  }
  for (const g of SERVICE_GROUPS) {
    const s = d.services?.[g];
    if (!s) errors.push(`service ${g} missing`);
    else if (!Array.isArray(s.topics) || s.topics.length === 0 || !s.ask?.en || !s.ask?.km)
      errors.push(`service ${g} lacks topics or ask`);
  }
  for (const h of HOME_TYPES) if (!d.home_types?.[h]) errors.push(`home type ${h} missing`);

  if (!Array.isArray(d.khans) || d.khans.length !== 14) errors.push('expected 14 khans');
  else if (new Set(d.khans.map((k) => k.code)).size !== 14) errors.push('duplicate khan codes');

  if (!Array.isArray(d.records) || d.records.length !== 60) {
    errors.push('expected 60 records');
    return errors;
  }
  if (new Set(d.records.map((r) => r.odc_id)).size !== 60) errors.push('duplicate odc_id');

  for (const g of SERVICE_GROUPS) {
    for (const h of HOME_TYPES) {
      const rows = d.records
        .filter((r) => r.service === g && r.home_type === h)
        .sort((a, b) => a.min_exclusive_m2 - b.min_exclusive_m2);
      if (rows.length !== 5) {
        errors.push(`${g}/${h}: expected 5 bands, found ${rows.length}`);
        continue;
      }
      let expectedMin = 0;
      for (const r of rows) {
        if (r.min_exclusive_m2 !== expectedMin || !(r.max_inclusive_m2 > r.min_exclusive_m2))
          errors.push(`${g}/${h}: band gap or overlap at ODC ${r.odc_id}`);
        expectedMin = r.max_inclusive_m2;
      }
      if (expectedMin !== 500) errors.push(`${g}/${h}: bands do not end at 500`);
    }
  }
  for (const k of d.khans ?? []) {
    const o = k.office;
    if (o === undefined) errors.push(`khan ${k.code}: office must be set, or null when ODC has none`);
    else if (o && (!o.address?.en || !o.address?.km || !Array.isArray(o.phones)))
      errors.push(`khan ${k.code}: office lacks an address or phone list`);
  }
  for (const r of d.records) {
    if (r.documents === undefined)
      errors.push(`ODC ${r.odc_id}: documents must be set, or null when there is no list`);
    else if (r.documents) {
      if (r.documents.length === 0) errors.push(`ODC ${r.odc_id}: empty document list, use null`);
      for (const doc of r.documents)
        if (!doc.en || !doc.km || !(doc.copies === null || (Number.isInteger(doc.copies) && doc.copies > 0)))
          errors.push(`ODC ${r.odc_id}: a document lacks a name or has a bad number of copies`);
    }
    const fee = r.fee;
    const amount = (n: unknown) => Number.isInteger(n) && (n as number) > 0;
    if (fee === undefined) errors.push(`ODC ${r.odc_id}: fee must be set, or null when it is withheld`);
    else if (
      fee !== null &&
      !(fee.kind === 'riel' && amount(fee.in_town_khr) && amount(fee.out_of_town_khr)) &&
      !(fee.kind === 'percent_of_permit_fee' && typeof fee.percent === 'number' && fee.percent > 0 && fee.percent <= 100)
    )
      errors.push(`ODC ${r.odc_id}: fee is neither riel amounts nor a share of the permit fee`);
    if (!(SERVICE_GROUPS as readonly string[]).includes(r.service))
      errors.push(`ODC ${r.odc_id}: unknown service ${r.service}`);
    if (!(HOME_TYPES as readonly string[]).includes(r.home_type))
      errors.push(`ODC ${r.odc_id}: unknown home type ${r.home_type}`);
  }
  return errors;
}
