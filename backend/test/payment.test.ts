import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import jwt from 'jsonwebtoken';
import express from 'express';
import { configureApp } from '../src/application.ts';

const app = configureApp(express());

test('card checkout requires a matching verified ZAR payment', async t => {
  process.env.JWT_SECRET = randomUUID();
  process.env.PAYSTACK_SECRET_KEY = 'sk_test_mock';
  const user = { id: randomUUID(), name: 'Test', surname: 'User', phone: '0123456789' };
  const item = randomUUID();
  const orderId = randomUUID();
  const row = { paystack_reference: '', id: orderId, payment_status: 'unpaid', total_cents: 9000 };
  let updates = 0;
  const db = {
    async connect() { return db; },
    release() {},
    async query(sql: string, args: string[]) {
      if (sql.includes('FROM users')) return { rows: [user] };
      if (sql.includes('FROM menu_items')) return { rows: [{ id: item, name: 'Latte', price_cents: 4500 }] };
      if (sql.includes('INSERT INTO orders')) {
        row.paystack_reference = args[7];
        return { rowCount: 1 };
      }
      if (sql.includes('FROM saved_cards')) return { rows: [] };
      if (sql.includes('INSERT INTO order_items')) return { rows: [{ id: randomUUID() }] };
      if (sql.includes('FROM orders')) return { rows: args[1] === user.id ? [row] : [] };
      if (sql.includes('SET payment_status')) {
        updates++;
        row.payment_status = 'paid';
        return { rowCount: 1 };
      }
      return {};
    },
  };
  app.locals.db = db;
  const server = app.listen(0, '127.0.0.1');
  t.after(() => { server.close(); });
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const { port } = address;
  const request = globalThis.fetch;
  let approved = false;
  let amount = 8999;
  const url = 'https://checkout.paystack.com/mock';
  t.mock.method(globalThis, 'fetch', async (endpoint: string, options: { body: string }) => {
    const reference = row.paystack_reference;
    if (endpoint.endsWith('/initialize')) {
      const input = JSON.parse(options.body);
      assert.equal(input.currency, 'ZAR');
      assert.equal(input.amount, 9000);
      assert.deepEqual(input.channels, ['card']);
      assert.equal(input.reference, reference);
      return Response.json({ status: true, data: { reference, authorization_url: url } });
    }
    assert.ok(endpoint.endsWith('/verify/' + reference));
    return Response.json({ status: true, data: {
      status: approved ? 'success' : 'abandoned', reference, amount,
      currency: 'ZAR', channel: 'card', domain: 'test',
    } });
  });
  const token = jwt.sign({}, process.env.JWT_SECRET!, { subject: user.id, expiresIn: '1h' });
  const post = (path: string, body = {}) => request(`http://127.0.0.1:${port}/api/checkout/${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ orderId, ...body }),
  });
  const details = { address: 'Test Street', totalCents: 9000,
    lines: [{ id: item, quantity: 2, optionIds: [] }] };
  assert.equal((await post('card', { ...details, cardId: randomUUID() })).status, 404);
  assert.equal((await post('card', { ...details, totalCents: 8999 })).status, 409);
  assert.equal((await (await post('card', details)).json()).url, url);
  assert.equal((await post('verify')).status, 409);
  approved = true;
  assert.equal((await post('verify')).status, 503);
  assert.equal(updates, 0);
  amount = 9000;
  assert.equal((await post('verify')).status, 200);
  assert.equal((await post('verify')).status, 200);
  assert.equal(updates, 1);
});
