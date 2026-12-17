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

  async function get(path, bearer, status) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/${path}`, {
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

  async function update(data, status, bearer = token) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/profile`, {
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
  const queue = await get('admin/orders', token, 200);
  assert.equal(queue.length, 1);
  assert.equal(queue[0].totalCents, 6500);
  await client.query("UPDATE pg_temp.users SET role = 'customer' WHERE id = $1", [user.id]);
  await get('admin/orders', token, 403);
  await client.query('DELETE FROM pg_temp.users WHERE id = $1', [user.id]);
  await get('profile', token, 401);
});
