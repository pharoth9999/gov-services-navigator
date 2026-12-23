import type { KhanOffice, RecordDocument, RecordFee } from '../../reference/dataset.types.js';
import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

// Reference data only. These tables mirror data/F5_Construction_Data.json and
// are written exclusively by the seed. There is deliberately no table for
// citizens, cases, descriptions, accounts or uploads.

/** One row per seeded JSON version. The latest is the active one. */
@Entity('dataset_versions')
export class DatasetVersionEntity {
  @PrimaryColumn({ type: 'varchar', length: 32 }) version: string;
  @Column({ type: 'varchar', length: 200 }) name: string;
  @Column({ type: 'date' }) reviewed_on: string;
  @Column({ type: 'integer' }) odc_dataset_year: number;
  @Column({ type: 'char', length: 64 }) source_sha256: string;
  /** metadata, sources, scope, notice, common_office_question, review_flags */
  @Column({ type: 'jsonb' }) content: Record<string, unknown>;
  @CreateDateColumn({ type: 'timestamptz' }) seeded_at: Date;
}

@Entity('khans')
export class KhanEntity {
  @PrimaryColumn({ type: 'varchar', length: 8 }) code: string;
  @Column({ type: 'text' }) en: string;
  @Column({ type: 'text' }) km: string;
  /** null: ODC has no office record for this khan. */
  @Column({ type: 'jsonb', nullable: true }) office: KhanOffice | null;
}

@Entity('home_types')
export class HomeTypeEntity {
  @PrimaryColumn({ type: 'varchar', length: 32 }) key: string;
  @Column({ type: 'text' }) en: string;
  @Column({ type: 'text' }) km: string;
}

@Entity('services')
export class ServiceEntity {
  @PrimaryColumn({ type: 'varchar', length: 32 }) key: string;
  @Column({ type: 'text' }) en: string;
  @Column({ type: 'text' }) km: string;
  @Column({ type: 'jsonb' }) topics: Array<{ en: string; km: string }>;
  @Column({ type: 'jsonb' }) ask: { en: string; km: string };
}

/** Exact citizen action -> catalogue group used for lookup. */
@Entity('actions')
export class ActionEntity {
  @PrimaryColumn({ type: 'varchar', length: 32 }) key: string;
  @Column({ type: 'varchar', length: 32 }) service_key: string;
}

const numeric = {
  to: (v: number) => v,
  from: (v: string | number) => Number(v),
};

/** The 60 ODC residential rows. Bounds are (min_exclusive, max_inclusive]. */
@Entity('odc_records')
export class OdcRecordEntity {
  @PrimaryColumn({ type: 'integer' }) odc_id: number;
  @Column({ type: 'varchar', length: 32 }) service: string;
  @Column({ type: 'varchar', length: 32 }) home_type: string;
  @Column({ type: 'numeric', transformer: numeric }) min_exclusive_m2: number;
  @Column({ type: 'numeric', transformer: numeric }) max_inclusive_m2: number;
  /** null: no document list for this record. */
  @Column({ type: 'jsonb', nullable: true }) documents: RecordDocument[] | null;
  /** ODC's 2020 fee; null when withheld (review flags). */
  @Column({ type: 'jsonb', nullable: true }) fee: RecordFee | null;
}

export const REFERENCE_ENTITIES = [
  DatasetVersionEntity,
  KhanEntity,
  HomeTypeEntity,
  ServiceEntity,
  ActionEntity,
  OdcRecordEntity,
];
