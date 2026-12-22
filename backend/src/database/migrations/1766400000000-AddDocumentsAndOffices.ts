import type { MigrationInterface, QueryRunner } from 'typeorm';

/** ODC document list per record and One Window office per khan. Filled by the seed. */
export class AddDocumentsAndOffices1766400000000 implements MigrationInterface {
  name = 'AddDocumentsAndOffices1766400000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE khans ADD COLUMN office jsonb`);
    await q.query(`ALTER TABLE odc_records ADD COLUMN documents jsonb`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE odc_records DROP COLUMN documents`);
    await q.query(`ALTER TABLE khans DROP COLUMN office`);
  }
}
