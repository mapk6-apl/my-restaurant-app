import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import express from 'express';
import { configureApp } from '../src/application.ts';

const app = configureApp(express());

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
  const migration = await readFile(new URL('../sql/migrations/005_google_codes.sql', import.meta.url), 'utf8');
  await client.query(migration.replace('CREATE TABLE IF NOT EXISTS', 'CREATE TEMP TABLE'));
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
  process.env.PUBLIC_API_ORIGIN = 'http://localhost:3000';
  const browser = async (origin: string) => fetch(url + '/browser', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ idToken: 'test-token' }),
  });
  const redeem = (code: string, profile?: object) => fetch(url + '/code', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, profile }),
  });
  assert.equal((await browser('https://example.com')).status, 403);
  const issue = async () => {
    const reply = await browser('http://localhost:3000');
    assert.equal(reply.status, 200);
    return (await reply.json()).code as string;
  };
  const code = await issue();
  assert.match(code, /^[A-F0-9]{10}$/);
  const attempts = await Promise.all([redeem(code.toLowerCase()), redeem(code)]);
  assert.deepEqual(attempts.map(r => r.status).sort(), [200, 401]);
  const stale = await issue();
  await client.query('UPDATE pg_temp.google_sign_in_codes SET expires_at = now()');
  assert.equal((await redeem(stale)).status, 401);
  identity.sub = randomUUID();
  await post('test-token', 409, profile);
  identity.email = 'new@example.com';
  const signup = await issue();
  assert.equal((await (await redeem(signup)).json()).needsProfile, true);
  assert.equal((await redeem(signup, profile)).status, 201);
  assert.equal((await redeem(signup, profile)).status, 401);
});
