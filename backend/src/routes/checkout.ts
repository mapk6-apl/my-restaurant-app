import type { PoolClient } from 'pg';
import { createHash, randomUUID } from 'node:crypto';
import { cardCheckout, chargeSavedCard, configured, verifyCardPayment } from '../paystack.ts';
import { Router } from 'express';
import { requireUser } from '../middleware/auth.ts';

const router = Router();
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

interface MenuRow {
  id: string;
  name: string;
  price_cents: number;
  option_id: string | null;
  option_group: string | null;
  option_name: string | null;
  extra_cents: number | null;
  delivery_fee_cents: number | null;
}

interface MenuDatabase {
  query(sql: string, params: [string[]]): Promise<{ rows: MenuRow[] }>;
}

export async function quoteCart(db: MenuDatabase, lines: unknown) {
  if (!Array.isArray(lines) || !lines.length || lines.some(line =>
    !uuid.test(line?.id) || !Number.isSafeInteger(line.quantity) || line.quantity < 1 ||
    !Array.isArray(line.optionIds) || line.optionIds.some((id: unknown) => typeof id !== 'string' || !uuid.test(id)))) return null;

  // Fetch current prices and options together, including items with no extras.
  const { rows } = await db.query(`
    SELECT m.id, m.name, m.price_cents, o.id AS option_id, o.option_group, o.name AS option_name, o.extra_cents,
           (SELECT delivery_fee_cents FROM restaurant WHERE id = 1) AS delivery_fee_cents
    FROM menu_items m LEFT JOIN item_options o ON o.menu_item_id = m.id
    WHERE m.available AND m.id = ANY($1::uuid[])
  `, [lines.map(line => line.id)]);

  let subtotalCents = 0;
  const totals = [];
  const items = [];
  for (const line of lines) {
    const matches = rows.filter(row => row.id === line.id);
    if (!matches.length) return null;
    const groups = new Set(matches.map(row => row.option_group).filter(Boolean));
    const options = [];
    let price = matches[0].price_cents;
    for (const id of line.optionIds) {
      const option = matches.find(row => row.option_id === id);
      if (!option || !groups.delete(option.option_group)) return null;
      options.push(option);
      price += option.extra_cents ?? 0;
    }
    if (groups.size) return null;
    const total = price * line.quantity;
    subtotalCents += total;
    if (subtotalCents > 2147483647) return null;
    totals.push(total);
    items.push({ item: matches[0], quantity: line.quantity, options });
  }
  // Apply delivery once per order, including carts with multiple items.
  const deliveryFeeCents = rows[0].delivery_fee_cents ?? 0;
  const totalCents = subtotalCents + deliveryFeeCents;
  if (totalCents > 2147483647) return null;
  return { items, totals, subtotalCents, deliveryFeeCents, totalCents };
}

router.post('/quote', requireUser, async (req, res) => {
  try {
    const quote = await quoteCart(req.app.locals.db, req.body?.lines);
    if (!quote) return res.status(409).json({ error: 'An item or option is unavailable. Review your cart.' });
    const { totals, subtotalCents, deliveryFeeCents, totalCents } = quote;
    res.json({ orderId: randomUUID(), totals, subtotalCents, deliveryFeeCents, totalCents });
  } catch {
    res.status(503).json({ error: 'Could not check menu prices. Try again.' });
  }
});


type CartQuote = NonNullable<Awaited<ReturnType<typeof quoteCart>>>;

async function saveItems(db: PoolClient, orderId: string, items: CartQuote['items']) {
  for (const { item, quantity, options } of items) {
    const { rows } = await db.query(`
      INSERT INTO order_items (order_id, menu_item_id, name, base_price_cents, quantity)
      VALUES ($1, $2, $3, $4, $5) RETURNING id
    `, [orderId, item.id, item.name, item.price_cents, quantity]);
    for (const option of options) {
      await db.query(`
        INSERT INTO order_item_options (order_item_id, option_group, name, extra_cents)
        VALUES ($1, $2, $3, $4)
      `, [rows[0].id, option.option_group, option.option_name, option.extra_cents]);
    }
  }
}

router.post('/card', requireUser, async (req, res) => {
  const { orderId, address, lines, cardId = null, totalCents } = req.body ?? {};
  if (typeof orderId !== 'string' || !uuid.test(orderId) || typeof address !== 'string' ||
      !address.trim() || (cardId !== null && !uuid.test(cardId)) ||
      !Number.isSafeInteger(totalCents) || totalCents < 1) {
    return res.status(400).json({ error: 'Check the delivery address and order total.' });
  }
  if (!configured()) return res.status(503).json({ error: 'Paystack test key missing on the server.' });
  const hash = createHash('sha256').update(JSON.stringify([lines, address.trim(), totalCents, cardId])).digest('hex');
  const reference = 'order-' + randomUUID();
  const user = req.user;
  let db;
  try {
    db = await req.app.locals.db.connect();
    await db.query('BEGIN');
    const quote = await quoteCart(db, lines);
    if (!quote || quote.totalCents !== totalCents) {
      await db.query('ROLLBACK');
      return res.status(409).json({ error: 'Prices, options or delivery fees changed. Review your cart again.' });
    }

    let card;
    if (cardId) {
      const result = await db.query('SELECT authorization_code, billing_email FROM saved_cards WHERE id = $1 AND user_id = $2',
        [cardId, user.id]);
      card = result.rows[0];
      if (!card) {
        await db.query('ROLLBACK');
        return res.status(404).json({ error: 'Choose another card.' });
      }
    }
    // A retry of the same checkout must not create a second order.
    const inserted = await db.query(`
      INSERT INTO orders (id, user_id, delivery_address, contact_name, contact_phone,
                          subtotal_cents, delivery_fee_cents, paystack_reference, checkout_hash)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (id) DO NOTHING
    `, [orderId, user.id, address.trim(), user.name + ' ' + user.surname, user.phone,
      quote.subtotalCents, quote.deliveryFeeCents, reference, hash]);
    if (inserted.rowCount) await saveItems(db, orderId, quote.items);
    await db.query('COMMIT');
    db.release();
    db = null;

    const pool = req.app.locals.db;
    if (!inserted.rowCount) {
      const { rows } = await pool.query(`
        SELECT paystack_url FROM orders WHERE id = $1 AND user_id = $2 AND checkout_hash = $3
      `, [orderId, user.id, hash]);
      if (!rows.length) return res.status(409).json({ error: 'Reopen checkout to change this order.' });
      return res.json({ orderId, url: rows[0].paystack_url });
    }
    if (card) {
      await chargeSavedCard(card, totalCents, reference);
      return res.json({ orderId, url: null });
    }
    const url = await cardCheckout(user.email, totalCents, reference);
    await pool.query('UPDATE orders SET paystack_url = $1 WHERE id = $2', [url, orderId]);
    res.json({ orderId, url });
  } catch {
    if (db) await db.query('ROLLBACK').catch(() => {});
    res.status(503).json({ error: 'Could not start card payment. Check payment status before retrying.' });
  } finally {
    db?.release();
  }
});

router.post('/verify', requireUser, async (req, res) => {
  const orderId = req.body?.orderId;
  if (!uuid.test(orderId)) return res.status(400).json({ error: 'Invalid order.' });
  try {
    const db = req.app.locals.db;
    const { rows } = await db.query(`
      SELECT paystack_reference, total_cents, payment_status FROM orders
      WHERE id = $1 AND user_id = $2
    `, [orderId, req.user.id]);
    const order = rows[0];
    if (!order?.paystack_reference) return res.status(404).json({ error: 'Order not found.' });
    if (order.payment_status === 'paid') return res.json({ orderId });
    const payment = await verifyCardPayment(order.paystack_reference, order.total_cents);
    if (!payment) return res.status(409).json({ error: 'Payment incomplete. Your cart is saved.' });
    await db.query(`
      UPDATE orders SET payment_status = 'paid', paystack_url = NULL
      WHERE id = $1 AND user_id = $2 AND payment_status = 'unpaid'
    `, [orderId, req.user.id]);
    res.json({ orderId });
  } catch {
    res.status(503).json({ error: 'Could not verify payment. Check again before starting another order.' });
  }
});

export default router;
