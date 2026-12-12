'use strict';
// Log in with pathofexile.com (GGG's OAuth, PKCE, a public client): the only way GGG gives out PoE2 characters.
// The browser opens GGG's login page; GGG sends the code back to a one-time server on 127.0.0.1.
const http = require('http');
const crypto = require('crypto');

// GGG registers each app's client id (oauth@grindinggear.com). Until PoE Helper has one, the login is off.
// shortcut: set by env var for testing, put the real id here once GGG sends it
const CLIENT_ID = process.env.POEHELPER_GGG_CLIENT || '';
const SCOPE = 'account:characters';
const WEB = 'https://www.pathofexile.com';

const b64url = (buf) => buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** store: { get() -> token object or null, set(token or null) }; the token is kept encrypted by the caller. */
function createOAuth({ store, openExternal, fetchImpl = fetch, version, contact = () => '', log = () => {} }) {
  const userAgent = () => `OAuth ${CLIENT_ID}/${version} (contact: ${contact() || 'none'})`.replace(/[^\x20-\x7E]/g, '');

  async function tokenRequest(form) {
    const r = await fetchImpl(`${WEB}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': userAgent() },
      body: new URLSearchParams({ client_id: CLIENT_ID, ...form }).toString(),
      signal: AbortSignal.timeout(30000),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) throw new Error(j.error_description || j.error || `pathofexile.com said ${r.status}`);
    const t = { access: j.access_token, refresh: j.refresh_token || null, expires: Date.now() + (j.expires_in || 0) * 1000, user: j.username || null };
    store.set(t);
    return t;
  }

  /** Opens the login in your browser and waits (up to 5 minutes) for GGG to send you back. */
  function login() {
    if (!CLIENT_ID) return Promise.reject(new Error('Logging in with pathofexile.com isn\'t switched on yet in this version.'));
    const verifier = b64url(crypto.randomBytes(32));
    const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
    const state = b64url(crypto.randomBytes(16));
    return new Promise((resolve, reject) => {
      let redirect = '';
      const done = (err, val) => { clearTimeout(timer); server.close(); if (err) reject(err); else resolve(val); };
      const server = http.createServer((req, res) => {
        const u = new URL(req.url, 'http://127.0.0.1');
        if (u.pathname !== '/') { res.writeHead(404).end(); return; }
        const ok = u.searchParams.get('state') === state && u.searchParams.get('code');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
          .end(`<p style="font:16px sans-serif">${ok ? 'Logged in. You can close this tab and go back to PoE Helper.' : 'The login didn\'t finish. Try again from PoE Helper.'}</p>`);
        if (!ok) { done(new Error(u.searchParams.get('error_description') || 'The login was cancelled.')); return; }
        tokenRequest({ grant_type: 'authorization_code', code: u.searchParams.get('code'), redirect_uri: redirect, scope: SCOPE, code_verifier: verifier })
          .then((t) => done(null, { user: t.user }), done);
      });
      const timer = setTimeout(() => done(new Error('The login timed out.')), 5 * 60 * 1000);
      server.on('error', done);
      server.listen(0, '127.0.0.1', () => {
        redirect = `http://127.0.0.1:${server.address().port}`;
        const q = new URLSearchParams({ client_id: CLIENT_ID, response_type: 'code', scope: SCOPE, state, redirect_uri: redirect, code_challenge: challenge, code_challenge_method: 'S256' });
        openExternal(`${WEB}/oauth/authorize?${q}`);
      });
    });
  }

  /** { token, userAgent } for GggClient, refreshed when it has run out; null when you aren't logged in. */
  async function auth() {
    let t = store.get();
    if (!t?.access) return null;
    if (t.expires && t.expires < Date.now() + 60000) {
      if (!t.refresh) { store.set(null); return null; }
      try { t = await tokenRequest({ grant_type: 'refresh_token', refresh_token: t.refresh }); } catch (e) { log('oauth refresh', e.message); store.set(null); return null; }
    }
    return { token: t.access, userAgent: userAgent() };
  }

  return { available: !!CLIENT_ID, login, auth, loggedIn: () => !!store.get()?.access, user: () => store.get()?.user || null, logout: () => store.set(null) };
}

module.exports = { createOAuth };
