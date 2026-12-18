import { Router } from 'express';
import { requireUser, requireAdmin } from '../middleware/auth.ts';

const router = Router();
router.use(requireUser, requireAdmin);

router.get('/dashboard', async (req, res) => {
  try {
    // Build all seven local dates so days without orders still appear.
    const { rows } = await req.app.locals.db.query(`
      WITH days AS (
        SELECT (now() AT TIME ZONE 'Africa/Johannesburg')::date - n AS day
        FROM generate_series(0, 6) AS n
      )
      SELECT to_char(day, 'YYYY-MM-DD') AS date, count(o.id)::int AS orders,
             COALESCE(sum(o.total_cents), 0) AS sales
      FROM days LEFT JOIN orders o ON o.payment_status = 'paid'
        AND o.created_at >= (day::timestamp AT TIME ZONE 'Africa/Johannesburg')
        AND o.created_at < ((day + 1)::timestamp AT TIME ZONE 'Africa/Johannesburg')
      GROUP BY day ORDER BY day
    `);
    const active = await req.app.locals.db.query(`
      SELECT status, count(*)::int AS count FROM orders
      WHERE payment_status = 'paid' AND status <> 'completed' GROUP BY status
    `);
    res.json({
      days: rows.map((row: { date: string; orders: number; sales: string }) => ({ date: row.date, orders: row.orders, salesCents: Number(row.sales) })),
      active: Object.fromEntries(active.rows.map((row: { status: string; count: number }) => [row.status, row.count])),
    });
  } catch {
    res.status(503).json({ error: 'Could not load dashboard totals.' });
  }
});

router.get(['/orders', '/history'], async (req, res) => {
  const history = req.path === '/history';
  const { search = '', days = '0', page = '0' } = req.query;
  if (history && (typeof search !== 'string' || search.length > 100 ||
      typeof days !== 'string' || !['0', '1', '7', '30'].includes(days) ||
      typeof page !== 'string' || !/^\d{1,6}$/.test(page))) {
    return res.status(400).json({ error: 'Invalid history filters.' });
  }
  const pageSize = 20;
  // Filter by the local date the order was placed, just like the sales chart.
  const completed = `
    AND status = 'completed'
    AND ($2::int = 0 OR created_at >=
      (((now() AT TIME ZONE 'Africa/Johannesburg')::date - ($2::int - 1))::timestamp AT TIME ZONE 'Africa/Johannesburg'))
    AND (strpos(lower(contact_name), lower($1)) > 0 OR strpos(contact_phone, $1) > 0
         OR strpos(id::text, lower($1)) > 0)
    ORDER BY created_at DESC, id DESC LIMIT $3 OFFSET $4`;
  const active = "AND status <> 'completed' ORDER BY created_at, id";
  try {
    const { rows } = await req.app.locals.db.query(`
      SELECT id, contact_name AS "contactName", status,
             contact_phone AS "contactPhone", delivery_address AS "deliveryAddress",
             subtotal_cents AS "subtotalCents", delivery_fee_cents AS "deliveryFeeCents",
             total_cents AS "totalCents", created_at AS "createdAt",
             ARRAY(
               SELECT json_build_object('id', i.id, 'name', i.name, 'quantity', i.quantity,
                 'totalCents', (i.base_price_cents + COALESCE(sum(o.extra_cents), 0)) * i.quantity,
                 'options', COALESCE(string_agg(o.option_group || ': ' || o.name, ' · ' ORDER BY o.option_group), ''))
               FROM order_items i LEFT JOIN order_item_options o ON o.order_item_id = i.id
               WHERE i.order_id = orders.id GROUP BY i.id ORDER BY i.name, i.id
             ) AS items
      FROM orders
      WHERE payment_status = 'paid' ${history ? completed : active}
    `, history ? [String(search).trim(), Number(days), pageSize + 1, Number(page) * pageSize] : []);
    if (history) return res.json({ orders: rows.slice(0, pageSize), hasMore: rows.length > pageSize });
    res.json(rows);
  } catch {
    res.status(503).json({ error: 'Could not load orders.' });
  }
});

const previousStatus = new Map([
  ['preparing', 'pending'],
  ['out_for_delivery', 'preparing'],
  ['completed', 'out_for_delivery'],
]);

router.patch('/orders/:id', async (req, res) => {
  const status = req.body?.status;
  const previous = previousStatus.get(status);
  if (!previous) return res.status(400).json({ error: 'Invalid order status.' });
  try {
    // A second tap cannot advance the same order twice.
    const { rows } = await req.app.locals.db.query(`
      UPDATE orders SET status = $1
      WHERE id::text = $2 AND status = $3 AND payment_status = 'paid'
      RETURNING id, status
    `, [status, req.params.id, previous]);
    if (!rows.length) return res.status(409).json({ error: 'Refresh the queue before updating this order.' });
    res.json(rows[0]);
  } catch {
    res.status(503).json({ error: 'Could not update this order.' });
  }
});

export default router;
