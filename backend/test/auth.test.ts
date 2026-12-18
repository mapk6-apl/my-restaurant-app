import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import test from 'node:test';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import express from 'express';
import { configureApp } from '../src/application.ts';

const app = configureApp(express());

test('customer registration and login', { skip: !process.env.DATABASE_URL }, async t => {
  const { default: pool } = await import('../src/db.ts');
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
  t.after(() => { server.close(); });
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const { port } = address;

  async function post(path: string, data: unknown, status: number) {
    const response = await fetch(`http://127.0.0.1:${port}/api/auth/${path}`, {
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
  assert.ok(typeof claims !== 'string' && claims.exp && claims.iat);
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

  async function get(path: string, bearer: string | null, status: number) {
    const response = await fetch(`http://127.0.0.1:${port}/api/${path}`, {
      headers: bearer ? { Authorization: 'Bearer ' + bearer } : {},
    });
    assert.equal(response.status, status, path);
    return response.json();
  }

  await get('profile', null, 401);
  await get('profile', token + 'bad', 401);
  const expired = jwt.sign({ sub: user.id, exp: 1 }, process.env.JWT_SECRET);
  await get('profile', expired, 401);
  assert.deepEqual(await get('profile?role=admin', login.token, 200), user);
  await get('admin/orders', null, 401);
  await get('admin/orders', token, 403);

  async function update(data: unknown, status: number, bearer = token) {
    const response = await fetch(`http://127.0.0.1:${port}/api/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + bearer },
      body: JSON.stringify(data),
    });
    assert.equal(response.status, status);
    return response.json();
  }

  await update({ name: 'Sam' }, 401, expired);
  await update({ role: 'admin' }, 400);
  await update({ address: '  ' }, 400);
  await update({ phone: 'abc' }, 400);
  await update({ email: 'invalid' }, 400);
  const other = await post('register', { ...account, email: 'other@example.com' }, 201);
  await update({ id: other.user.id, name: 'Sam' }, 400);
  // A rejected duplicate email would otherwise abort the whole test transaction.
  await client.query('SAVEPOINT duplicate_email');
  await update({ email: 'OTHER@example.com' }, 409);
  await client.query('ROLLBACK TO duplicate_email');
  const moved = await update({ address: ' 12 Main Road ' }, 200);
  assert.deepEqual(moved, { ...user, address: '12 Main Road' });
  const changed = await update({
    name: 'Sam', surname: 'Green', email: ' SAM@example.com ', phone: '+27 82 111 2222',
  }, 200);
  assert.deepEqual(changed, {
    ...moved, name: 'Sam', surname: 'Green', email: 'sam@example.com', phone: '+27821112222',
  });
  assert.deepEqual(await get('profile', other.token, 200), other.user);
  const signedIn = await post('login', { email: changed.email, password: account.password }, 200);
  assert.deepEqual(signedIn.user, changed);

  await client.query('CREATE TEMP TABLE orders (LIKE public.orders INCLUDING ALL) ON COMMIT DROP');
  await client.query(`
    INSERT INTO pg_temp.orders (user_id, delivery_address, contact_name, contact_phone,
                                subtotal_cents, delivery_fee_cents, payment_status, status)
    VALUES ($1, 'Test', 'Alex', '000', 4500, 2000, 'paid', 'pending'),
           ($1, 'Test', 'Alex', '000', 4500, 2000, 'unpaid', 'pending'),
           ($1, 'Test', 'Alex', '000', 4500, 2000, 'paid', 'completed')
  `, [user.id]);
  await client.query("UPDATE pg_temp.users SET role = 'admin' WHERE id = $1", [user.id]);
  await client.query('CREATE TEMP TABLE restaurant (LIKE public.restaurant INCLUDING ALL) ON COMMIT DROP');
  const shop = { name: 'Sombr', address: 'Test Street', phone: '0123456789',
    openingHours: 'Mon–Sat 08:00–17:00', deliveryFeeCents: 1500 };
  async function saveShop(bearer: string, fee: number, expected: number) {
    const result = await fetch(`http://127.0.0.1:${port}/api/admin/restaurant`, {
      method: 'PUT', headers: { Authorization: 'Bearer ' + bearer, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...shop, deliveryFeeCents: fee }),
    });
    assert.equal(result.status, expected);
  }
  assert.equal(await get('restaurant', null, 200), null);
  await saveShop(other.token, 1500, 403);
  await saveShop(token, -1, 400);
  await saveShop(token, 1500, 200);
  assert.deepEqual(await get('restaurant', null, 200), shop);
  await saveShop(token, 0, 200);
  assert.equal((await get('restaurant', null, 200)).deliveryFeeCents, 0);
  const queue = await get('admin/orders', token, 200);
  assert.equal(queue.length, 1);
  assert.equal(queue[0].totalCents, 6500);
  await get('admin/dashboard', null, 401);
  await get('admin/dashboard', other.token, 403);
  const dashboard = await get('admin/dashboard', token, 200);
  assert.equal(dashboard.days.length, 7);
  assert.equal(dashboard.days.at(-1).orders, 2);
  assert.equal(dashboard.days.at(-1).salesCents, 13000);
  assert.equal(dashboard.days[0].salesCents, 0);
  assert.deepEqual(dashboard.active, { pending: 1 });
  const id = queue[0].id;
  await client.query('CREATE TEMP TABLE order_items (LIKE public.order_items INCLUDING ALL) ON COMMIT DROP');
  await client.query('CREATE TEMP TABLE order_item_options (LIKE public.order_item_options INCLUDING ALL) ON COMMIT DROP');
  await client.query(`
    WITH item AS (
      INSERT INTO pg_temp.order_items (order_id, name, base_price_cents, quantity)
      VALUES ($1, 'Latte', 4000, 1) RETURNING id
    )
    INSERT INTO pg_temp.order_item_options (order_item_id, option_group, name, extra_cents)
    SELECT id, 'Milk', 'Oat', 500 FROM item
  `, [id]);
  const [ticket] = await get('admin/orders', token, 200);
  assert.equal(ticket.deliveryAddress, 'Test');
  assert.equal(ticket.items[0].name, 'Latte');
  assert.equal(ticket.items[0].options, 'Milk: Oat');
  await get('orders', null, 401);
  assert.deepEqual(await get('orders', other.token, 200), []);
  await get('orders/' + id, other.token, 404);
  const history = await get('orders', token, 200);
  assert.deepEqual(history.map((order: { status: string }) => order.status), ['pending', 'completed']);
  const receipt = await get('orders/' + id, token, 200);
  assert.equal(receipt.items[0].totalCents, 4500);
  assert.equal(receipt.items[0].options, 'Milk: Oat');

  async function advance(bearer: string, status: string, expected: number, target = id) {
    const result = await fetch(`http://127.0.0.1:${port}/api/admin/orders/${target}`, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer ' + bearer, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    assert.equal(result.status, expected);
  }
  const unpaid = await client.query("SELECT id FROM pg_temp.orders WHERE payment_status = 'unpaid'");
  await advance(token, 'preparing', 409, unpaid.rows[0].id);
  await advance(other.token, 'preparing', 403);
  await advance(token, 'completed', 409);
  await advance(token, 'preparing', 200);
  await advance(token, 'preparing', 409);
  await advance(token, 'out_for_delivery', 200);
  await get('admin/history', other.token, 403);
  await get('admin/history?days=-1', token, 400);
  assert.equal((await get('admin/history', token, 200)).orders.length, 1);
  await advance(token, 'completed', 200);
  const completed = await get('admin/history?search=' + id.slice(0, 8) + '&days=1', token, 200);
  assert.equal(completed.orders.length, 1);
  assert.equal(completed.orders[0].items[0].options, 'Milk: Oat');
  assert.equal(completed.orders[0].items[0].totalCents, 4500);
  assert.equal(completed.orders[0].deliveryFeeCents, 2000);
  assert.equal(completed.hasMore, false);
  assert.equal((await get('admin/history?search=alex', token, 200)).orders.length, 2);
  assert.deepEqual((await get('admin/history?page=1', token, 200)).orders, []);
  assert.equal((await get('orders/' + id, token, 200)).status, 'completed');
  assert.deepEqual(await get('admin/orders', token, 200), []);
  assert.deepEqual((await get('admin/dashboard', token, 200)).active, {});
  await client.query("UPDATE pg_temp.users SET role = 'customer' WHERE id = $1", [user.id]);
  await get('admin/orders', token, 403);
  await client.query('DELETE FROM pg_temp.users WHERE id = $1', [user.id]);
  await get('profile', token, 401);
});
