import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';
import { configureApp } from '../src/application.ts';

const app = configureApp(express());

test('menu API with the Sombr starter menu', { skip: !process.env.DATABASE_URL }, async (t) => {
  const { default: pool } = await import('../src/db.ts');
  app.locals.db = pool;
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    server.close();
    await pool.end();
  });
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const { port } = address;

  async function get(path: string, status = 200) {
    const response = await fetch(`http://127.0.0.1:${port}/api/menu${path}`);
    assert.equal(response.status, status, path);
    return response.json();
  }

  const categories = await get('/categories');
  assert.ok(categories.some((category: { name: string }) => category.name === 'Coffee'));
  const items = await get('');
  assert.equal(items.find((item: { name: string }) => item.name === 'Pesto toastie').available, false);

  const [latte] = await get('?category=iced&search=LATTE');
  assert.equal(latte.priceCents, 4500);
  const details = await get('/' + latte.id);
  assert.equal(details.options.length, 9);
  const medium = details.options.find((option: { name: string }) => option.name === 'Medium');
  assert.equal(details.basePriceCents + medium.extraCents, latte.priceCents);
  assert.deepEqual(await get('?category=food&search=latte'), []);
  await get('/invalid', 400);
  await get('/00000000-0000-0000-0000-000000000000', 404);
});
