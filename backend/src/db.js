import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL?.trim();

if (!connectionString) {
  throw new Error('Set DATABASE_URL in backend/.env or the server environment.');
}

const pool = new Pool({
  connectionString,
  connectionTimeoutMillis: 10000,
});

pool.on('error', () => {
  console.error('An idle PostgreSQL connection was lost.');
});

export default pool;
