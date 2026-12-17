import { Router } from 'express';
import { requireUser } from '../middleware/auth.js';

const router = Router();
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

export async function quoteCart(db, lines) {
  if (!Array.isArray(lines) || !lines.length || lines.some(line =>
    !uuid.test(line?.id) || !Number.isSafeInteger(line.quantity) || line.quantity < 1 ||
    !Array.isArray(line.optionIds) || line.optionIds.some(id => !uuid.test(id)))) return null;

  // Fetch current prices and options together, including items with no extras.
  const { rows } = await db.query(`
    SELECT m.id, m.name, m.price_cents, o.id AS option_id, o.option_group, o.extra_cents
    FROM menu_items m LEFT JOIN item_options o ON o.menu_item_id = m.id
    WHERE m.available AND m.id = ANY($1::uuid[])
  `, [lines.map(line => line.id)]);

  let subtotalCents = 0;
  const totals = [];
  for (const line of lines) {
    const matches = rows.filter(row => row.id === line.id);
    if (!matches.length) return null;
    const groups = new Set(matches.map(row => row.option_group).filter(Boolean));
    let price = matches[0].price_cents;
    for (const id of line.optionIds) {
      const option = matches.find(row => row.option_id === id);
      if (!option || !groups.delete(option.option_group)) return null;
      price += option.extra_cents;
    }
    if (groups.size) return null;
    const total = price * line.quantity;
    subtotalCents += total;
    if (subtotalCents > 2147483647) return null;
    totals.push(total);
  }
  return { totals, subtotalCents, deliveryFeeCents: 0, totalCents: subtotalCents };
}

router.post('/quote', requireUser, async (req, res) => {
  try {
    const quote = await quoteCart(req.app.locals.db, req.body?.lines);
    if (!quote) return res.status(409).json({ error: 'An item or option is unavailable. Review your cart.' });
    res.json(quote);
  } catch {
    res.status(503).json({ error: 'Could not check menu prices. Try again.' });
  }
});

export default router;
