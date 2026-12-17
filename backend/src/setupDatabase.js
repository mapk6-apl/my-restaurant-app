import { readFile } from 'node:fs/promises';
import pool from './db.js';

try {
  const schema = await readFile(new URL('../sql/schema.sql', import.meta.url), 'utf8');
  await pool.query(schema);
  console.log('Sombr database schema created.');
} catch (error) {
  console.error('Database setup failed:', error.code, error.position);
  process.exitCode = 1;
} finally {
  await pool.end();
}
