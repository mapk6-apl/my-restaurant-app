import type { Request, Response, NextFunction } from 'express';
import { Router } from 'express';

const router = Router();

// The menu shows the medium price. Customisation starts from the base price.
const itemQuery = `
  SELECT m.id, m.name, m.description, m.image_url AS "imageUrl", m.available,
         c.name AS category, m.price_cents AS "basePriceCents",
         m.price_cents + COALESCE(medium.extra_cents, 0) AS "priceCents"
  FROM menu_items m
  JOIN categories c ON c.id = m.category_id
  LEFT JOIN item_options medium ON medium.menu_item_id = m.id
    AND medium.option_group = 'Size' AND medium.name = 'Medium'
`;

router.get('/categories', async (req, res) => {
  const result = await req.app.locals.db.query('SELECT id, name, icon FROM categories ORDER BY name');
  res.json(result.rows);
});

router.get('/', async (req, res) => {
  const { category = '', search = '' } = req.query;
  if (typeof category !== 'string' || typeof search !== 'string') {
    return res.status(400).json({ error: 'Use one category and one search term.' });
  }

  // Iced drinks also appear under Coffee.
  const result = await req.app.locals.db.query(`
    ${itemQuery}
    WHERE ($1 IN ('', 'all') OR lower(c.name) = $1
           OR ($1 = 'iced' AND m.name ILIKE 'Iced %'))
      AND strpos(lower(m.name), lower($2)) > 0
    ORDER BY m.available DESC, c.name, m.name
  `, [category.trim().toLowerCase(), search.trim()]);
  res.json(result.rows);
});

router.get('/:id/photo', async (req, res) => {
  const { rows } = await req.app.locals.db.query(
    'SELECT photo FROM menu_items WHERE id::text = $1', [req.params.id]);
  if (!rows[0]?.photo) return res.sendStatus(404);
  res.type('jpeg').set('X-Content-Type-Options', 'nosniff').send(rows[0].photo);
});

router.get('/:id', async (req, res) => {
  const { id } = req.params;
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)) {
    return res.status(400).json({ error: 'Invalid menu item ID.' });
  }

  const db = req.app.locals.db;
  const { rows } = await db.query(`${itemQuery} WHERE m.id = $1`, [id]);
  if (!rows.length) {
    return res.status(404).json({ error: 'Menu item not found.' });
  }

  const options = await db.query(`
    SELECT id, option_group AS "group", name, extra_cents AS "extraCents"
    FROM item_options
    WHERE menu_item_id = $1
    ORDER BY option_group, extra_cents, name
  `, [id]);
  res.json({ ...rows[0], options: options.rows });
});

router.use((error: NodeJS.ErrnoException & { status?: number }, req: Request, res: Response, next: NextFunction) => {
  console.error('Menu request failed:', error.code);
  res.status(500).json({ error: 'Could not load the menu.' });
});

export default router;
