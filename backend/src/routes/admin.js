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

export default router;
