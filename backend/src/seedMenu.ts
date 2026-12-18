import { readFile } from 'node:fs/promises';
import pool from './db.ts';

try {
  const sql = await readFile(new URL('../sql/menu.sql', import.meta.url), 'utf8');
  const result = await pool.query(sql);
  console.log('New menu items:', result.rows.length);
} catch (error) {
  console.error('Menu setup failed:', error instanceof Error && 'code' in error ? error.code : 'Unknown database error');
  process.exitCode = 1;
} finally {
  await pool.end();
}
