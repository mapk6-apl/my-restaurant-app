import { readFile } from 'node:fs/promises';
import pool from './db.ts';

try {
  const schema = await readFile(new URL('../sql/schema.sql', import.meta.url), 'utf8');
  await pool.query(schema);
  console.log('Sombr database schema created.');
} catch (error) {
  console.error('Database setup failed:', error instanceof Error && 'code' in error ? error.code : 'Unknown database error');
  process.exitCode = 1;
} finally {
  await pool.end();
}
