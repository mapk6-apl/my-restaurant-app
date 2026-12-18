import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import app from '../src/app.ts';

test('Google registration and returning sign-in', { skip: !process.env.DATABASE_URL }, async t => {
  const { default: pool } = await import('../src/db.ts');
  const client = await pool.connect();
  t.after(async () => {
    await client.query('ROLLBACK');
    client.release();
    await pool.end();
  });
  await client.query('BEGIN');
  await client.query('CREATE TEMP TABLE users (LIKE public.users INCLUDING ALL) ON COMMIT DROP');
  app.locals.db = client;
  process.env.JWT_SECRET = randomUUID();
  process.env.GOOGLE_WEB_CLIENT_ID = 'test-client';
  const server = app.listen(0, '127.0.0.1');
  t.after(() => { server.close(); });
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const url = `http://127.0.0.1:${address.port}/api/auth/google`;

  async function post(idToken: string, status: number, profile?: object) {
    const response = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken, profile }),
    });
    assert.equal(response.status, status);
    return response.json();
  }

  await post('', 400);
  await post('invalid', 401);
  const identity = { sub: randomUUID(), email: 'alex@example.com', email_verified: false };
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async (options: { audience: string; idToken: string }) => {
    assert.equal(options.audience, 'test-client');
    assert.equal(options.idToken, 'test-token');
    return { getPayload: () => identity };
  });
  await post('test-token', 401);
  identity.email_verified = true;
  const prompt = await post('test-token', 200);
  assert.equal(prompt.needsProfile, true);
  assert.equal(prompt.token, undefined);
  const profile = { name: 'Alex', surname: 'Test', address: '12 Main Road', phone: '0820000000',
    role: 'admin', email: 'other@example.com' };
  await post('test-token', 400, { ...profile, phone: 'x' });
  const { user, token } = await post('test-token', 201, profile);
  assert.equal(user.email, identity.email);
  assert.equal(user.role, 'customer');
  assert.equal(jwt.verify(token, process.env.JWT_SECRET).sub, user.id);
  assert.deepEqual((await post('test-token', 200)).user, user);
  identity.sub = randomUUID();
  await post('test-token', 409, profile);
});
