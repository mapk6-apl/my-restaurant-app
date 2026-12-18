import type { Request, Response, NextFunction } from 'express';
import { Router } from 'express';
import { requireUser } from '../middleware/auth.ts';

const router = Router();
router.use(requireUser);

router.get('/', async (req, res) => {
  const { rows } = await req.app.locals.db.query(`
    SELECT id, status, created_at AS "createdAt", total_cents AS "totalCents"
    FROM orders WHERE user_id = $1 AND payment_status = 'paid'
    ORDER BY (status = 'completed'), created_at DESC, id
  `, [req.user.id]);
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const db = req.app.locals.db;
  const { rows } = await db.query(`
    SELECT id, status, created_at AS "createdAt", delivery_address AS "deliveryAddress",
           subtotal_cents AS "subtotalCents", delivery_fee_cents AS "deliveryFeeCents",
           total_cents AS "totalCents"
    FROM orders WHERE user_id = $1 AND id::text = $2 AND payment_status = 'paid'
  `, [req.user.id, req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Order not found.' });

  // Receipts use the names and prices saved at checkout.
  const items = await db.query(`
    SELECT i.id, i.name, i.quantity,
      ((i.base_price_cents + COALESCE(sum(o.extra_cents), 0)) * i.quantity)::integer AS "totalCents",
      COALESCE(string_agg(o.option_group || ': ' || o.name, ' · ' ORDER BY o.option_group), '') AS options
    FROM order_items i LEFT JOIN order_item_options o ON o.order_item_id = i.id
    WHERE i.order_id = $1 GROUP BY i.id ORDER BY i.name, i.id
  `, [rows[0].id]);
  res.json({ ...rows[0], items: items.rows });
});

router.use((error: NodeJS.ErrnoException & { status?: number }, req: Request, res: Response, next: NextFunction) => {
  res.status(503).json({ error: 'Could not load your orders.' });
});

export default router;
