import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitReferenceData1766300000000 implements MigrationInterface {
  name = 'InitReferenceData1766300000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE dataset_versions (
        version varchar(32) PRIMARY KEY,
        name varchar(200) NOT NULL,
        reviewed_on date NOT NULL,
        odc_dataset_year integer NOT NULL,
        source_sha256 char(64) NOT NULL,
        content jsonb NOT NULL,
        seeded_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`
      CREATE TABLE khans (
        code varchar(8) PRIMARY KEY,
        en text NOT NULL,
        km text NOT NULL
      )`);
    await q.query(`
      CREATE TABLE home_types (
        key varchar(32) PRIMARY KEY,
        en text NOT NULL,
        km text NOT NULL
      )`);
    await q.query(`
      CREATE TABLE services (
        key varchar(32) PRIMARY KEY,
        en text NOT NULL,
        km text NOT NULL,
        topics jsonb NOT NULL,
        ask jsonb NOT NULL
      )`);
    await q.query(`
      CREATE TABLE actions (
        key varchar(32) PRIMARY KEY,
        service_key varchar(32) NOT NULL REFERENCES services(key)
      )`);
    await q.query(`
      CREATE TABLE odc_records (
        odc_id integer PRIMARY KEY,
        service varchar(32) NOT NULL REFERENCES services(key),
        home_type varchar(32) NOT NULL REFERENCES home_types(key),
        min_exclusive_m2 numeric NOT NULL,
        max_inclusive_m2 numeric NOT NULL,
        CONSTRAINT odc_records_band_ck CHECK (min_exclusive_m2 >= 0 AND max_inclusive_m2 > min_exclusive_m2),
        CONSTRAINT odc_records_band_uq UNIQUE (service, home_type, min_exclusive_m2)
      )`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE odc_records`);
    await q.query(`DROP TABLE actions`);
    await q.query(`DROP TABLE services`);
    await q.query(`DROP TABLE home_types`);
    await q.query(`DROP TABLE khans`);
    await q.query(`DROP TABLE dataset_versions`);
  }
}
