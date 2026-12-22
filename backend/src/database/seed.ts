// Versioned seed: loads data/F5_Construction_Data.json into the reference tables.
// Usage: npm run db:seed            (skips if this version and file hash are already loaded)
//        npm run db:seed -- --force (reloads the same version)
// The JSON stays the single source of truth; the tables are replaced as a whole
// inside one transaction, never edited row by row.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createDataSource } from './data-source.js';
import {
  ActionEntity,
  DatasetVersionEntity,
  HomeTypeEntity,
  KhanEntity,
  OdcRecordEntity,
  ServiceEntity,
} from './entities/reference.entities.js';
import type { Dataset } from '../reference/dataset.types.js';
import { validateDataset } from '../reference/dataset.validate.js';

const file = resolve(process.env.DATA_FILE ?? '../data/F5_Construction_Data.json');
const raw = readFileSync(file);
const sha = createHash('sha256').update(raw).digest('hex');
const data = JSON.parse(raw.toString('utf8')) as Dataset;

const problems = validateDataset(data);
if (problems.length) {
  console.error(`Refusing to seed ${file}:\n - ${problems.join('\n - ')}`);
  process.exit(1);
}

const ds = createDataSource();
await ds.initialize();
try {
  const existing = await ds.getRepository(DatasetVersionEntity).findOneBy({ version: data.version });
  if (existing && existing.source_sha256 !== sha && !process.argv.includes('--force')) {
    console.error(
      `Version ${data.version} is already seeded from a different file (hash differs). ` +
        'Bump "version" in the JSON for a new edition, or pass --force after review.',
    );
    process.exit(1);
  }
  if (existing && existing.source_sha256 === sha && !process.argv.includes('--force')) {
    console.log(`Dataset version ${data.version} already seeded. Nothing to do.`);
  } else {
    await ds.transaction(async (m) => {
      await m.query('TRUNCATE odc_records, actions, services, home_types, khans');
      await m.getRepository(KhanEntity).insert(data.khans.map(({ code, en, km, office }) => ({ code, en, km, office })));
      await m.getRepository(HomeTypeEntity).insert(
        Object.entries(data.home_types).map(([key, v]) => ({ key, en: v.en, km: v.km })),
      );
      await m.getRepository(ServiceEntity).insert(
        Object.entries(data.services).map(([key, s]) => ({ key, en: s.en, km: s.km, topics: s.topics, ask: s.ask })),
      );
      await m.getRepository(ActionEntity).insert(
        Object.entries(data.actions).map(([key, service_key]) => ({ key, service_key })),
      );
      await m.getRepository(OdcRecordEntity).insert(data.records.map((r) => ({ ...r })));
      await m.getRepository(DatasetVersionEntity).delete({ version: data.version });
      await m.getRepository(DatasetVersionEntity).insert({
        version: data.version,
        name: data.name,
        reviewed_on: data.metadata.reviewed_on,
        odc_dataset_year: data.metadata.odc_dataset_year,
        source_sha256: sha,
        content: {
          metadata: data.metadata,
          sources: data.sources,
          scope: data.scope,
          notice: data.notice,
          common_office_question: data.common_office_question,
          review_flags: data.review_flags,
        },
      });
    });
    console.log(
      `Seeded dataset version ${data.version}: ${data.records.length} records, ${data.khans.length} khans, ` +
        `${Object.keys(data.services).length} services, ${Object.keys(data.actions).length} actions.`,
    );
  }
} finally {
  await ds.destroy();
}
