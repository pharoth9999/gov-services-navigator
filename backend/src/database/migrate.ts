// Usage: npm run db:migrate   (or npm run db:migrate -- --revert)
import { createDataSource } from './data-source.js';

const ds = createDataSource();
await ds.initialize();
try {
  if (process.argv.includes('--revert')) {
    await ds.undoLastMigration();
    console.log('Reverted the last migration.');
  } else {
    const ran = await ds.runMigrations({ transaction: 'all' });
    console.log(ran.length ? `Applied: ${ran.map((m) => m.name).join(', ')}` : 'No pending migrations.');
  }
} finally {
  await ds.destroy();
}
