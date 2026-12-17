import { Router } from 'express';
import { requireUser, requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(requireUser, requireAdmin);

router.get('/orders', async (req, res) => {
  try {
    const { rows } = await req.app.locals.db.query(`
      SELECT id, contact_name AS "contactName", status,
             total_cents AS "totalCents", created_at AS "createdAt"
      FROM orders
      WHERE payment_status = 'paid' AND status <> 'completed'
      ORDER BY created_at, id
    `);
    res.json(rows);
  } catch {
    res.status(503).json({ error: 'Could not load the order queue.' });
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
