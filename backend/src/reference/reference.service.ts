import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import {
  ActionEntity,
  DatasetVersionEntity,
  HomeTypeEntity,
  KhanEntity,
  OdcRecordEntity,
  ServiceEntity,
} from '../database/entities/reference.entities.js';
import type { Dataset } from './dataset.types.js';
import { validateDataset } from './dataset.validate.js';

/**
 * Loads the seeded reference tables once into an in-memory snapshot with the
 * same shape as the JSON. If the database is unreachable or the snapshot fails
 * validation, `get()` returns null and matching reports `unresolved`.
 */
@Injectable()
export class ReferenceService implements OnModuleInit {
  private readonly logger = new Logger(ReferenceService.name);
  private snapshot: Dataset | null = null;

  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  async onModuleInit() {
    await this.load();
  }

  async get(): Promise<Dataset | null> {
    if (!this.snapshot) await this.load();
    return this.snapshot;
  }

  private async load() {
    try {
      const [version] = await this.ds
        .getRepository(DatasetVersionEntity)
        .find({ order: { seeded_at: 'DESC' }, take: 1 });
      if (!version) {
        this.logger.warn('No dataset seeded yet. Run `npm run db:seed`.');
        return;
      }
      const [khans, homeTypes, services, actions, records] = await Promise.all([
        this.ds.getRepository(KhanEntity).find({ order: { code: 'ASC' } }),
        this.ds.getRepository(HomeTypeEntity).find(),
        this.ds.getRepository(ServiceEntity).find(),
        this.ds.getRepository(ActionEntity).find(),
        this.ds.getRepository(OdcRecordEntity).find({ order: { odc_id: 'ASC' } }),
      ]);
      const c = version.content as Pick<
        Dataset,
        'metadata' | 'sources' | 'scope' | 'notice' | 'common_office_question' | 'review_flags'
      >;
      const dataset: Dataset = {
        name: version.name,
        version: version.version,
        metadata: c.metadata,
        sources: c.sources,
        scope: c.scope,
        notice: c.notice,
        common_office_question: c.common_office_question,
        review_flags: c.review_flags,
        khans: khans.map(({ code, en, km, office }) => ({ code, en, km, office })),
        home_types: Object.fromEntries(homeTypes.map((h) => [h.key, { en: h.en, km: h.km }])),
        services: Object.fromEntries(
          services.map((s) => [s.key, { en: s.en, km: s.km, topics: s.topics, ask: s.ask }]),
        ),
        actions: Object.fromEntries(actions.map((a) => [a.key, a.service_key])),
        records: records.map(({ odc_id, service, home_type, min_exclusive_m2, max_inclusive_m2, documents, fee }) => ({
          odc_id,
          service,
          home_type,
          min_exclusive_m2,
          max_inclusive_m2,
          documents,
          fee,
        })),
      };
      const problems = validateDataset(dataset);
      if (problems.length) {
        this.logger.error(`Seeded reference data failed validation: ${problems.join('; ')}`);
        return;
      }
      this.snapshot = dataset;
      this.logger.log(`Reference data version ${dataset.version} loaded (${records.length} records).`);
    } catch (err) {
      this.logger.error(`Could not load reference data: ${(err as Error).message}`);
    }
  }
}
