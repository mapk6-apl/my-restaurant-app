import pool from './db.ts';

try {
  await pool.query('SELECT 1');
  console.log('Connected to PostgreSQL.');
} catch (error) {
  console.error('PostgreSQL connection failed:', error instanceof Error && 'code' in error ? error.code : 'Check DATABASE_URL and network access.');
  process.exitCode = 1;
} finally {
  await pool.end();
}
