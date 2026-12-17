import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import test from 'node:test';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';

test('customer registration and login', { skip: !process.env.DATABASE_URL }, async t => {
  const { default: pool } = await import('../src/db.js');
  const client = await pool.connect();
  t.after(async () => {
    await client.query('ROLLBACK');
    client.release();
    await pool.end();
  });
  // Only this connection sees the temporary users table.
  await client.query('BEGIN');
  await client.query('CREATE TEMP TABLE users (LIKE public.users INCLUDING ALL) ON COMMIT DROP');
  app.locals.db = client;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');

  async function post(path, data, status) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    assert.equal(response.status, status, path);
    return response.json();
  }

  const account = {
    email: ' Alex@example.com ', password: 'coffee-test', role: 'admin',
    name: 'Alex', surname: 'Test', phone: '082 000 0000', address: 'Test Street',
  };
  await post('register', { ...account, address: '' }, 400);
  await post('register', { ...account, password: 'é'.repeat(37) }, 400);
  const { user, token } = await post('register', account, 201);
  assert.equal(user.role, 'customer');
  assert.equal(user.email, 'alex@example.com');
  assert.equal(user.password_hash, undefined);
  const claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  assert.equal(claims.sub, user.id);
  assert.equal(claims.exp - claims.iat, 3600);
  const { rows } = await client.query('SELECT password_hash FROM pg_temp.users');
  assert.ok(await bcrypt.compare(account.password, rows[0].password_hash));
  await post('register', { ...account, email: user.email }, 409);
  const login = await post('login', { email: user.email, password: account.password }, 200);
  assert.deepEqual(login.user, user);
  const wrong = await post('login', { ...account, password: 'incorrect' }, 401);
  const unknown = await post('login', { ...account, email: 'missing@example.com' }, 401);
  assert.deepEqual(wrong, unknown);
});
