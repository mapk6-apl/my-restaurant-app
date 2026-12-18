import type { Request, Response, NextFunction } from 'express';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { validEmail, normalisePhone } from '../profileValidation.ts';

const router = Router();
const userFields = 'id, name, surname, email, phone, address, role';
const rounds = 12;
// Unknown emails still go through a password comparison.
const fallbackHash = bcrypt.hashSync('unused', rounds);

router.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  skipSuccessfulRequests: true,
  message: { error: 'Too many attempts. Please try again later.' },
}));

function credentials(req: Request, res: Response, next: NextFunction) {
  res.set('Cache-Control', 'no-store');
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    return res.status(503).json({ error: 'Sign-in is not configured.' });
  }
  const { email, password } = req.body ?? {};
  if (!validEmail(email)) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }
  // bcrypt ignores bytes after the first 72.
  if (typeof password !== 'string' || password.length < 6 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ error: 'Use at least 6 characters and at most 72 bytes for your password.' });
  }
  req.body.email = email.trim().toLowerCase();
  next();
}

function session(user: Express.Request['user']) {
  const token = jwt.sign({}, process.env.JWT_SECRET!, {
    subject: user.id,
    algorithm: 'HS256',
    expiresIn: '1h',
  });
  return { user, token };
}

router.post('/register', credentials, async (req, res) => {
  const { name, surname, email, password, phone, address } = req.body;
  if (![name, surname, phone, address].every(value => typeof value === 'string' && value.trim())) {
    return res.status(400).json({ error: 'Enter your name, surname, phone number and address.' });
  }
  const number = normalisePhone(phone);
  if (!number) {
    return res.status(400).json({ error: 'Enter a valid phone number.' });
  }

  const hash = await bcrypt.hash(password, rounds);
  // PostgreSQL assigns the customer role to new accounts.
  const { rows } = await req.app.locals.db.query(`
    INSERT INTO users (name, surname, email, password_hash, phone, address)
    VALUES ($1, $2, $3, $4, $5, $6)
    ON CONFLICT (lower(trim(email))) DO NOTHING
    RETURNING ${userFields}
  `, [name.trim(), surname.trim(), email, hash, number, address.trim()]);
  if (!rows.length) {
    return res.status(409).json({ error: 'That email is already registered.' });
  }
  res.status(201).json(session(rows[0]));
});

router.post('/login', credentials, async (req, res) => {
  const { email, password } = req.body;
  const { rows } = await req.app.locals.db.query(
    `SELECT ${userFields}, password_hash FROM users WHERE lower(trim(email)) = $1`,
    [email]
  );
  const { password_hash, ...user } = rows[0] ?? {};
  const matches = await bcrypt.compare(password, password_hash || fallbackHash);
  if (!password_hash || !matches) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }
  res.json(session(user));
});

router.use((error: NodeJS.ErrnoException & { status?: number }, req: Request, res: Response, next: NextFunction) => {
  console.error('Authentication failed:', error.code);
  res.status(500).json({ error: 'Could not process your request.' });
});

export default router;
