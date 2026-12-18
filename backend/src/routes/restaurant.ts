import { requireAdmin, requireUser } from '../middleware/auth.ts';
import { normalisePhone } from '../profileValidation.ts';

const fields = `name, address, phone, opening_hours AS "openingHours",
  delivery_fee_cents AS "deliveryFeeCents"`;

export function restaurantRoutes(app: import('express').Express) {
  app.get('/api/restaurant', async (req, res) => {
    try {
      const { rows } = await req.app.locals.db.query(`SELECT ${fields} FROM restaurant WHERE id = 1`);
      res.json(rows[0] ?? null);
    } catch {
      res.status(503).json({ error: 'Could not load restaurant details.' });
    }
  });

  app.put('/api/admin/restaurant', requireUser, requireAdmin, async (req, res) => {
    const { name, phone, address, openingHours, deliveryFeeCents } = req.body ?? {};
    if ([name, address, openingHours].some(value => typeof value !== 'string' || !value.trim())) {
      return res.status(400).json({ error: 'Enter a name, address and opening hours.' });
    }
    const number = typeof phone === 'string' && normalisePhone(phone);
    if (!number) return res.status(400).json({ error: 'Enter a valid contact number.' });
    if (!Number.isInteger(deliveryFeeCents) || deliveryFeeCents < 0 || deliveryFeeCents > 99999999) {
      return res.status(400).json({ error: 'Enter a valid delivery fee.' });
    }
    try {
      const { rows } = await req.app.locals.db.query(`
        INSERT INTO restaurant (id, name, address, phone, opening_hours, delivery_fee_cents)
        VALUES (1, $1, $2, $3, $4, $5)
        ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, address = EXCLUDED.address,
          phone = EXCLUDED.phone, opening_hours = EXCLUDED.opening_hours,
          delivery_fee_cents = EXCLUDED.delivery_fee_cents
        RETURNING ${fields}
      `, [name.trim(), address.trim(), number, openingHours.trim(), deliveryFeeCents]);
      res.json(rows[0]);
    } catch {
      res.status(503).json({ error: 'Could not save restaurant details.' });
    }
  });
}
