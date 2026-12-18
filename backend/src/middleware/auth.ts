import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export async function requireUser(req: Request, res: Response, next: NextFunction) {
  res.set('Cache-Control', 'no-store');
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    return res.status(503).json({ error: 'Sign-in is not configured.' });
  }

  const token = req.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) {
    return res.status(401).json({ error: 'Please sign in.' });
  }

  let claims;
  try {
    claims = jwt.verify(token, secret, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session.' });
  }

  if (typeof claims === 'string' || !Number.isInteger(claims.exp) || typeof claims.sub !== 'string' ||
      !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(claims.sub)) {
    return res.status(401).json({ error: 'Invalid session.' });
  }

  // Looking up the role here makes permission changes take effect immediately.
  try {
    const { rows } = await req.app.locals.db.query(
      'SELECT id, name, surname, email, phone, address, role FROM users WHERE id = $1',
      [claims.sub]
    );
    if (!rows.length) {
      return res.status(401).json({ error: 'Account no longer available.' });
    }
    req.user = rows[0];
  } catch {
    return res.status(503).json({ error: 'Could not load your account.' });
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  next();
}
