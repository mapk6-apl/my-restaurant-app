import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import jwt from 'jsonwebtoken';
import express from 'express';
import { configureApp } from '../src/application.ts';

const app = configureApp(express());

test('admin menu changes and photo retrieval', { skip: !process.env.DATABASE_URL }, async t => {
  const { default: pool } = await import('../src/db.ts');
  const client = await pool.connect();
  app.locals.db = client;
  process.env.JWT_SECRET = randomUUID();
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    server.close();
    await client.query('ROLLBACK');
    client.release();
    await pool.end();
  });
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const { port } = address;
  await client.query('BEGIN');
  for (const table of ['users', 'menu_items', 'item_options']) {
    await client.query(`CREATE TEMP TABLE ${table} (LIKE public.${table} INCLUDING ALL) ON COMMIT DROP`);
  }
  const user = randomUUID();
  await client.query(`INSERT INTO pg_temp.users (id,name,surname,email,phone,address,password_hash)
    VALUES ($1,'Test','User','test@example.com','000','Test','mock')`, [user]);
  const token = jwt.sign({}, process.env.JWT_SECRET!, { subject: user, expiresIn: '1h' });
  const origin = 'http://127.0.0.1:' + port;
  async function send(method: string, path: string, body?: unknown, status = 200) {
    const result = await fetch(origin + '/api/admin/menu' + path, {
      method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    assert.equal(result.status, status, method);
    return result.json();
  }
  const item = { name: 'Espresso', description: 'Double shot', category: 'Coffee',
    basePriceCents: 2000, available: true };
  await send('POST', '', item, 403);
  await client.query("UPDATE pg_temp.users SET role='admin'");
  await send('POST', '', item, 400);
  const photo = Buffer.from([255,216,255,224,255,217]);
  const { id } = await send('POST', '', { ...item, photo: photo.toString('base64') }, 201);
  const [created] = await send('GET', '');
  assert.equal(created.priceCents, 2500);
  await send('PUT', '/' + id, { ...item, name: 'Edited' });
  await send('PATCH', '/' + id, { available: false });
  const result = await (await fetch(origin + '/api/menu/' + id)).json();
  assert.equal(result.name, 'Edited');
  assert.equal(result.available, false);
  assert.equal(result.options.length, 9);
  assert.deepEqual(Buffer.from(await (await fetch(origin + result.imageUrl)).arrayBuffer()), photo);
  await send('DELETE', '/' + id);
  assert.deepEqual(await send('GET', ''), []);
});
