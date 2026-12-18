import type { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'node:crypto';
import { json, Router } from 'express';
import { requireAdmin, requireUser } from '../middleware/auth.ts';
import menu from './menu.ts';

const router = Router();
router.use(requireUser, requireAdmin, json({ limit: '3mb' }));
router.get('/', menu);

async function save(req: Request, res: Response) {
  const creating = req.method === 'POST';
  const id = creating ? randomUUID() : req.params.id;
  const { name, description, category, basePriceCents, available, photo } = req.body ?? {};
  if (typeof name !== 'string' || !name.trim() || typeof description !== 'string' || !description.trim() ||
      !['Coffee', 'Food'].includes(category) || typeof available !== 'boolean' ||
      !Number.isInteger(basePriceCents) || basePriceCents < 1 || basePriceCents > 99999999) {
    return res.status(400).json({ error: 'Check the item details and price.' });
  }
  const bytes = typeof photo === 'string' ? Buffer.from(photo, 'base64') : null;
  if ((creating || photo !== undefined) && (!bytes || bytes.length > 2097152 ||
      !bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) || bytes.readUInt16BE(bytes.length - 2) !== 65497)) {
    return res.status(400).json({ error: 'Choose a JPEG photo under 2 MB.' });
  }
  const url = bytes ? `/api/menu/${id}/photo?v=${randomUUID()}` : null;
  const db = req.app.locals.db;
  const params = [id, name.trim(), description.trim(), basePriceCents, available, url, bytes, category];
  // Existing products keep their category and the option IDs used by saved carts.
  const result = creating ? await db.query(`
    WITH added AS (
      INSERT INTO menu_items (id, name, description, price_cents, available, image_url, photo, category_id)
      SELECT $1, $2, $3, $4, $5, $6, $7, id FROM categories WHERE name = $8 RETURNING id
    ), defaults AS (
      INSERT INTO item_options (menu_item_id, option_group, name, extra_cents)
      SELECT added.id, opt.grp, opt.label, opt.extra FROM added CROSS JOIN (VALUES
        ('Size','Small',0), ('Size','Medium',500), ('Size','Large',1500),
        ('Milk','Whole',0), ('Milk','Oat',500), ('Milk','Soy',0),
        ('Sweetness','None',0), ('Sweetness','Regular',0), ('Sweetness','Extra',0)
      ) AS opt(grp,label,extra) WHERE $8 = 'Coffee'
    ) SELECT id FROM added
  `, params) : await db.query(`
    UPDATE menu_items SET name=$2, description=$3, price_cents=$4, available=$5,
      image_url=COALESCE($6,image_url), photo=COALESCE($7,photo)
    WHERE id::text=$1 AND category_id=(SELECT id FROM categories WHERE name=$8) RETURNING id
  `, params);
  if (!result.rowCount) return res.status(404).json({ error: 'Item or category not found.' });
  res.status(creating ? 201 : 200).json(result.rows[0]);
}

router.post('/', save);
router.put('/:id', save);
router.patch('/:id', async (req, res) => {
  if (typeof req.body?.available !== 'boolean') return res.status(400).json({ error: 'Choose availability.' });
  const result = await req.app.locals.db.query(
    'UPDATE menu_items SET available=$1 WHERE id::text=$2 RETURNING id, available',
    [req.body.available, req.params.id]);
  if (!result.rowCount) return res.status(404).json({ error: 'Item not found.' });
  res.json(result.rows[0]);
});

router.delete('/:id', async (req, res) => {
  const result = await req.app.locals.db.query('DELETE FROM menu_items WHERE id::text=$1', [req.params.id]);
  if (!result.rowCount) return res.status(404).json({ error: 'Item not found.' });
  res.json({ removed: true });
});

router.use((error: NodeJS.ErrnoException & { status?: number }, req: Request, res: Response, next: NextFunction) => {
  if (error.status === 413) return res.status(413).json({ error: 'Choose a photo under 2 MB.' });
  res.status(503).json({ error: 'Could not update the menu.' });
});

export default router;
