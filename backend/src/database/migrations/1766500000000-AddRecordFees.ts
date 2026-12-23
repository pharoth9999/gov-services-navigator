import type { MigrationInterface, QueryRunner } from 'typeorm';

/** ODC's 2020 service fee per record (dataset 1.2). Filled by the seed; null when withheld. */
export class AddRecordFees1766500000000 implements MigrationInterface {
  name = 'AddRecordFees1766500000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE odc_records ADD COLUMN fee jsonb`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE odc_records DROP COLUMN fee`);
  }
}
