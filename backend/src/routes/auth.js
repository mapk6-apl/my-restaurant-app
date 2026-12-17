import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';

const router = Router();
const google = new OAuth2Client();

export async function verifyGoogleUser(req, res, next) {
  const idToken = req.body?.idToken;
  if (typeof idToken !== 'string' || !idToken.trim()) {
    return res.status(400).json({ error: 'Google ID token required.' });
  }

  // The audience check only accepts tokens issued for Sombr.
  const audience = process.env.GOOGLE_WEB_CLIENT_ID?.trim();
  if (!audience) {
    return res.status(503).json({ error: 'Google sign-in is not configured.' });
  }

  let profile;
  try {
    const ticket = await google.verifyIdToken({ idToken, audience });
    profile = ticket.getPayload();
  } catch (error) {
    if (error.code || error.response) {
      return res.status(503).json({ error: 'Google sign-in is temporarily unavailable.' });
    }
    return res.status(401).json({ error: 'Invalid or expired Google ID token.' });
  }

  if (!profile?.sub || !profile.email || profile.email_verified !== true) {
    return res.status(401).json({ error: 'A verified Google account is required.' });
  }

  req.googleUser = profile;
  next();
}

router.post('/google', verifyGoogleUser, async (req, res) => {
  const profile = req.googleUser;
  res.set('Cache-Control', 'no-store');

  try {
    // The Google ID stays the same even if the contact email changes.
    const { rows } = await req.app.locals.db.query(
      'SELECT id, name, surname, email, phone, address, role FROM users WHERE google_id = $1',
      [profile.sub]
    );

    if (rows.length) {
      return res.json({ needsRegistration: false, user: rows[0] });
    }

    res.json({
      needsRegistration: true,
      profile: {
        name: profile.given_name ?? '',
        surname: profile.family_name ?? '',
        email: profile.email,
      },
    });
  } catch {
    res.status(503).json({ error: 'Could not load your profile.' });
  }
});

export default router;
