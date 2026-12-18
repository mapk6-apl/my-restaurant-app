import { Router } from 'express';
import { requireUser } from '../middleware/auth.ts';
import { validEmail, normalisePhone } from '../profileValidation.ts';

const router = Router();
const editable = ['name', 'surname', 'email', 'phone', 'address'];

router.use(requireUser);

router.get('/', (req, res) => {
  res.json(req.user);
});

router.patch('/', async (req, res) => {
  const fields = Object.entries(req.body ?? {});
  if (!fields.length || fields.some(([key]) => !editable.includes(key))) {
    return res.status(400).json({ error: 'Choose a valid profile field to update.' });
  }
  if (fields.some(([, value]) => typeof value !== 'string' || !value.trim())) {
    return res.status(400).json({ error: 'Profile details cannot be blank.' });
  }

  const { name, surname, email, phone, address } = req.body;
  if (email && !validEmail(email)) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }
  const number = phone && normalisePhone(phone);
  if (phone && !number) {
    return res.status(400).json({ error: 'Enter a valid phone number.' });
  }

  try {
    // COALESCE keeps the current value for fields left out of the request.
    const { rows } = await req.app.locals.db.query(`
      UPDATE users SET
        name = COALESCE($1, name),
        surname = COALESCE($2, surname),
        email = COALESCE($3, email),
        phone = COALESCE($4, phone),
        address = COALESCE($5, address)
      WHERE id = $6
      RETURNING id, name, surname, email, phone, address, role
    `, [name?.trim(), surname?.trim(), email?.trim().toLowerCase(), number, address?.trim(), req.user.id]);

    if (!rows.length) return res.status(404).json({ error: 'Profile not found.' });
    res.json(rows[0]);
  } catch (error) {
    // Email is the only editable field with a unique index.
    if (error instanceof Error && 'code' in error && error.code === '23505') {
      return res.status(409).json({ error: 'That email is already registered.' });
    }
    res.status(503).json({ error: 'Could not update your profile.' });
  }
});

export default router;
