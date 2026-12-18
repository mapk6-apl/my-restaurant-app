import { createHash, randomBytes } from 'node:crypto';
import { googlePage } from '../googlePage.ts';
import type { Request, Response, NextFunction } from 'express';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { validEmail, normalisePhone } from '../profileValidation.ts';

const router = Router();
const google = new OAuth2Client();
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

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    return res.status(503).json({ error: 'Sign-in is not configured.' });
  }
  next();
});

function credentials(req: Request, res: Response, next: NextFunction) {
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

router.get('/google', (req, res) => {
  const clientId = process.env.GOOGLE_WEB_CLIENT_ID?.trim();
  if (!clientId || !/^[a-zA-Z0-9.-]+$/.test(clientId)) {
    return res.status(503).send('Google sign-in is not configured.');
  }
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'no-referrer-when-downgrade');
  res.send(googlePage(clientId));
});

function codeHash(code: string) {
  return createHash('sha256').update(code).digest('hex');
}

interface GoogleIdentity {
  sub: string;
  email: string;
  given_name?: string;
  family_name?: string;
}

router.post(['/google', '/google/browser'], async (req, res) => {
  if (req.path === '/google/browser') {
    const origin = process.env.PUBLIC_API_ORIGIN?.replace(/\/$/, '') || 'http://localhost:' + (process.env.PORT || 3000);
    if (req.get('Origin') !== origin || !req.is('application/json')) {
      return res.status(403).json({ error: 'Open the Sombr sign-in page.' });
    }
  }
  const audience = process.env.GOOGLE_WEB_CLIENT_ID?.trim();
  if (!audience) return res.status(503).json({ error: 'Google sign-in is not configured.' });
  const { idToken } = req.body ?? {};
  if (typeof idToken !== 'string' || !idToken.trim()) {
    return res.status(400).json({ error: 'Missing Google ID token.' });
  }

  let identity;
  try {
    const ticket = await google.verifyIdToken({ idToken, audience });
    identity = ticket.getPayload();
  } catch {
    return res.status(401).json({ error: 'Could not verify Google sign-in. Please try again.' });
  }
  if (!identity?.sub || identity.email_verified !== true || !validEmail(identity.email)) {
    return res.status(401).json({ error: 'Use a verified Google email address.' });
  }

  const verified = { ...identity, email: identity.email.trim().toLowerCase() };
  if (req.path === '/google/browser') {
    const code = randomBytes(5).toString('hex').toUpperCase();
    const db = req.app.locals.db;
    await db.query('DELETE FROM google_sign_in_codes WHERE expires_at <= now()');
    await db.query(`INSERT INTO google_sign_in_codes (code_hash, google_id, email, given_name, family_name)
      VALUES ($1, $2, $3, $4, $5)`, [codeHash(code), verified.sub, verified.email, verified.given_name, verified.family_name]);
    return res.json({ code });
  }
  return googleAccount(req, res, verified);
});

router.post('/google/code', async (req, res) => {
  const code = req.body?.code;
  if (typeof code !== 'string' || !/^[a-f0-9]{10}$/i.test(code)) {
    return res.status(400).json({ error: 'Enter the 10 characters shown in your browser.' });
  }
  const hash = codeHash(code.toUpperCase());
  const { rows } = await req.app.locals.db.query(`
    SELECT google_id AS sub, email, given_name, family_name FROM google_sign_in_codes
    WHERE code_hash = $1 AND expires_at > now()
  `, [hash]);
  if (!rows.length) return res.status(401).json({ error: 'Invalid or expired code. Sign in again.' });
  return googleAccount(req, res, rows[0], hash);
});

async function googleAccount(req: Request, res: Response, identity: GoogleIdentity, hash?: string) {
  const profile = req.body?.profile;
  // Google identifies the account by its subject, even if the email changes.
  const db = req.app.locals.db;
  const email = identity.email.trim().toLowerCase();
  const existing = await db.query(`SELECT ${userFields} FROM users WHERE google_id = $1`, [identity.sub]);
  // Only one request can exchange the code for a session.
  async function consumeCode() {
    if (!hash) return true;
    const result = await db.query(
      'DELETE FROM google_sign_in_codes WHERE code_hash = $1 AND expires_at > now()', [hash]
    );
    return result.rowCount === 1;
  }
  if (existing.rows.length) {
    if (!await consumeCode()) return res.status(401).json({ error: 'Code expired. Sign in again.' });
    return res.json(session(existing.rows[0]));
  }

  // Matching emails alone cannot grant access to a password account.
  const conflict = await db.query('SELECT 1 FROM users WHERE lower(trim(email)) = $1', [email]);
  if (conflict.rows.length) {
    return res.status(409).json({ error: 'This email is already registered. Sign in with your password.' });
  }
  if (!profile) {
    return res.json({
      needsProfile: true, email, name: identity.given_name ?? '', surname: identity.family_name ?? '',
    });
  }
  const { name, surname, phone, address } = profile;
  const number = typeof phone === 'string' && normalisePhone(phone);
  if (!number || ![name, surname, address].every(value => typeof value === 'string' && value.trim())) {
    return res.status(400).json({ error: 'Enter your name, surname, valid phone number and address.' });
  }
  if (!await consumeCode()) return res.status(401).json({ error: 'Code expired. Sign in again.' });
  const { rows } = await db.query(`
    INSERT INTO users (google_id, email, name, surname, phone, address)
    VALUES ($1, $2, $3, $4, $5, $6)
    ON CONFLICT DO NOTHING RETURNING ${userFields}
  `, [identity.sub, email, name.trim(), surname.trim(), number, address.trim()]);
  if (!rows.length) return res.status(409).json({ error: 'Account already exists. Sign in again.' });
  res.status(201).json(session(rows[0]));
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
