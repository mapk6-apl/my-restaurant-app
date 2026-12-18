import type { Request, Response, NextFunction } from 'express';
import { Router } from 'express';
import { requireUser } from '../middleware/auth.ts';
import { cardCheckout, configured, verifyCardPayment } from '../paystack.ts';

const router = Router();
router.use(requireUser);

router.get('/', async (req, res) => {
  const { rows } = await req.app.locals.db.query(
    'SELECT id, brand, last_four AS "lastFour" FROM saved_cards WHERE user_id = $1 ORDER BY id',
    [req.user.id]);
  res.json(rows);
});

router.delete('/:id', async (req, res) => {
  await req.app.locals.db.query('DELETE FROM saved_cards WHERE id::text = $1 AND user_id = $2',
    [req.params.id, req.user.id]);
  res.json({ removed: true });
});

router.post('/setup', async (req, res) => {
  if (!configured()) return res.status(503).json({ error: 'Paystack test key missing on the server.' });
  const { rows } = await req.app.locals.db.query('INSERT INTO card_setups (user_id) VALUES ($1) RETURNING id',
    [req.user.id]);
  const id = rows[0].id;
  // A small test payment creates a reusable card authorization.
  const url = await cardCheckout(req.user.email, 100, 'setup-' + id);
  res.json({ id, url });
});

router.post('/confirm', async (req, res) => {
  const db = req.app.locals.db;
  const params = [req.body?.id, req.user.id];
  const setup = await db.query(`
    SELECT id FROM card_setups WHERE id::text = $1 AND user_id = $2
      AND created_at > now() - interval '1 hour'
  `, params);
  if (!setup.rowCount) return res.status(404).json({ error: 'Please start card setup again.' });
  const payment = await verifyCardPayment('setup-' + params[0], 100);
  const auth = payment?.authorization;
  if (!auth?.reusable || !auth.signature || !auth.authorization_code) {
    return res.status(409).json({ error: 'No reusable card was confirmed. Try another test card.' });
  }
  const saved = await db.query(`
    WITH setup AS (DELETE FROM card_setups WHERE id::text = $1 AND user_id = $2 RETURNING user_id)
    INSERT INTO saved_cards (user_id, signature, authorization_code, billing_email, brand, last_four)
    SELECT user_id, $3, $4, $5, $6, $7 FROM setup
    ON CONFLICT (user_id, signature) DO UPDATE SET authorization_code = EXCLUDED.authorization_code,
      billing_email = EXCLUDED.billing_email
    RETURNING id
  `, [...params, auth.signature, auth.authorization_code, payment.customer.email, auth.brand || 'Card', auth.last4]);
  if (!saved.rowCount) return res.status(409).json({ error: 'Setup already used.' });
  res.json(saved.rows[0]);
});

router.use((error: NodeJS.ErrnoException & { status?: number }, req: Request, res: Response, next: NextFunction) => {
  res.status(503).json({ error: 'Could not access test cards. Please try again.' });
});

export default router;
