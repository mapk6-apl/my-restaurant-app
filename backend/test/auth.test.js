import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';
import { OAuth2Client } from 'google-auth-library';
import app from '../src/app.js';

const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const audience = 'sombr-test.apps.googleusercontent.com';

function token(overrides = {}) {
  const now = Math.floor(Date.now() / 1000);
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const header = encode({ alg: 'RS256', kid: 'test' });
  const payload = encode({
    iss: 'https://accounts.google.com', aud: audience, sub: 'google-123',
    iat: now, exp: now + 3600, email: 'test@example.com', email_verified: true,
    ...overrides,
  });
  const data = header + '.' + payload;
  return data + '.' + sign('sha256', Buffer.from(data), privateKey).toString('base64url');
}

test('Google sign-in checks identity before looking up a profile', async t => {
  // Only the key download is mocked. Google’s library still verifies the token.
  t.mock.method(OAuth2Client.prototype, 'getFederatedSignonCertsAsync', async () => ({
    certs: { test: publicKey.export({ type: 'spki', format: 'pem' }) },
  }));
  const previousId = process.env.GOOGLE_WEB_CLIENT_ID;
  const server = app.listen(0, '127.0.0.1');
  t.after(() => {
    server.close();
    delete app.locals.db;
    if (previousId === undefined) delete process.env.GOOGLE_WEB_CLIENT_ID;
    else process.env.GOOGLE_WEB_CLIENT_ID = previousId;
  });
  await once(server, 'listening');
  const login = idToken => fetch(`http://127.0.0.1:${server.address().port}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken, role: 'admin', google_id: 'other' }),
  });

  delete process.env.GOOGLE_WEB_CLIENT_ID;
  assert.equal((await login(token())).status, 503);
  process.env.GOOGLE_WEB_CLIENT_ID = audience;
  assert.equal((await login()).status, 400);
  assert.equal((await login(token({ aud: 'other' }))).status, 401);
  assert.equal((await login(token({ exp: 1 }))).status, 401);
  assert.equal((await login(token({ email_verified: false }))).status, 401);
  assert.equal((await login(token() + 'bad')).status, 401);

  const rows = [];
  app.locals.db = { query: async (sql, params) => {
    assert.deepEqual(params, ['google-123']);
    return { rows };
  }};
  const firstVisit = await (await login(token())).json();
  assert.equal(firstVisit.needsRegistration, true);
  assert.equal(firstVisit.profile.email, 'test@example.com');

  rows.push({ id: '123', role: 'customer' });
  const returning = await (await login(token())).json();
  assert.deepEqual(returning, { needsRegistration: false, user: rows[0] });
});
