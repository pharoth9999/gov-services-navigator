import 'reflect-metadata';
import { DataSource, type DataSourceOptions } from 'typeorm';
import { REFERENCE_ENTITIES } from './entities/reference.entities.js';
import { InitReferenceData1766300000000 } from './migrations/1766300000000-InitReferenceData.js';
import { AddDocumentsAndOffices1766400000000 } from './migrations/1766400000000-AddDocumentsAndOffices.js';
import { AddRecordFees1766500000000 } from './migrations/1766500000000-AddRecordFees.js';

/** Shared options for the Nest app, the migration runner and the seed. */
export function databaseOptions(): DataSourceOptions {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set. Copy backend/.env.example to backend/.env.');
  return {
    type: 'postgres',
    url,
    entities: REFERENCE_ENTITIES,
    migrations: [InitReferenceData1766300000000, AddDocumentsAndOffices1766400000000, AddRecordFees1766500000000],
    synchronize: false,
    logging: ['error'],
  };
}

export const createDataSource = () => new DataSource(databaseOptions());
