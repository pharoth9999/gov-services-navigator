// Reads ODC's service fee for each record in data/F5_Construction_Data.json from
// ODC's open data portal (a CKAN DataStore, no key needed) and reports it.
//
//   node scripts/import-odc-fees.mjs           report only, changes nothing
//   node scripts/import-odc-fees.mjs --write   also writes `fee` into the JSON
//
// The Khmer file is the source, as for document names and copies
// (backend/docs/decisions.md). The English file is only compared, and every
// difference is reported. A record with a review flag about its fee
// (different_fees_by_language, atypical_tariff) gets `fee: null`: its figure is
// never quoted. After --write: bump the dataset version, review the diff, then
// run `npm run db:seed`.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const API = 'https://data.opendevelopmentcambodia.net/api/3/action/datastore_search';
/** "Administrative services provided by one window service office", Khmer and English CSVs. */
const KHMER = '0aade52c-8d39-45cc-bed7-0c3881218478';
const ENGLISH = '5c1b1e96-ac93-49ca-bc26-4f456e61313c';
/** Records whose fee our review flags say not to quote. */
const WITHHELD = { 189: 'different_fees_by_language', 190: 'atypical_tariff' };

const file = resolve(process.env.DATA_FILE ?? '../data/F5_Construction_Data.json');
const write = process.argv.includes('--write');

async function rows(resource) {
  const res = await fetch(`${API}?resource_id=${resource}&limit=5000`, { redirect: 'error', signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`ODC answered ${res.status} for ${resource}`);
  const body = await res.json();
  if (!body.success) throw new Error(`ODC could not read ${resource}`);
  return new Map(body.result.records.map((r) => [Number(r.no), r]));
}

const latin = (s) => s.replace(/[០-៩]/g, (d) => String(d.charCodeAt(0) - 0x17e0));
const amount = (s) => Number(s.replace(/[\s,]/g, ''));

/** ODC's Khmer "service standard" text to a fee, or null when it states neither form. */
function khmerFee(text) {
  const t = latin(text);
  const inTown = t.match(/ក្នុងក្រុង\s*:\s*([\d\s]+?)\s*រៀល/);
  const outOfTown = t.match(/ក្រៅក្រុង\s*:\s*([\d\s]+?)\s*រៀល/);
  if (inTown && outOfTown) return { kind: 'riel', in_town_khr: amount(inTown[1]), out_of_town_khr: amount(outOfTown[1]) };
  const percent = t.match(/([\d.]+)\s*%\s*នៃតម្លៃលិខិតអនុញ្ញាត/);
  if (percent) return { kind: 'percent_of_permit_fee', percent: Number(percent[1]) };
  return null;
}

/** The English text, only to compare. */
function englishFee(text) {
  const inTown = text.match(/(?:In town|City) specific fee:\s*KHR\s*([\d,]+)/);
  const outOfTown = text.match(/Out of town specific fee:\s*KHR\s*([\d,]+)/);
  if (inTown && outOfTown) return { kind: 'riel', in_town_khr: amount(inTown[1]), out_of_town_khr: amount(outOfTown[1]) };
  const percent = text.match(/([\d.]+)\s*% of permit fee/);
  if (percent) return { kind: 'percent_of_permit_fee', percent: Number(percent[1]) };
  return null;
}

const data = JSON.parse(readFileSync(file, 'utf8'));
const [km, en] = await Promise.all([rows(KHMER), rows(ENGLISH)]);
const problems = [];

for (const record of data.records) {
  const kmRow = km.get(record.odc_id);
  const enRow = en.get(record.odc_id);
  if (!kmRow) {
    problems.push(`ODC ${record.odc_id}: not in ODC's Khmer file`);
    continue;
  }
  const fee = khmerFee(kmRow['service standard'] ?? '');
  const english = enRow ? englishFee(enRow['service standard'] ?? '') : null;
  if (!fee) problems.push(`ODC ${record.odc_id}: no fee could be read from the Khmer text`);
  if (JSON.stringify(fee) !== JSON.stringify(english))
    console.log(`ODC ${record.odc_id}: Khmer ${JSON.stringify(fee)} differs from English ${JSON.stringify(english)}`);
  const withheld = WITHHELD[record.odc_id];
  if (withheld) console.log(`ODC ${record.odc_id}: withheld (${withheld}), Khmer says ${JSON.stringify(fee)}`);
  record.fee = withheld ? null : fee;
}

const counts = data.records.reduce((n, r) => ({ ...n, [r.fee?.kind ?? 'none']: (n[r.fee?.kind ?? 'none'] ?? 0) + 1 }), {});
console.log(`Fees: ${JSON.stringify(counts)}`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
if (write) {
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`Wrote fees into ${file}. Bump the dataset version, review the diff, then run npm run db:seed.`);
}
