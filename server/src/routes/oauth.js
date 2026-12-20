// Public OAuth endpoints the platforms redirect the user's browser to.
import { Router } from 'express';
import express from 'express';
import { config } from '../config.js';
import { PLATFORMS, PLATFORM_RULES } from '../lib/platforms.js';
import { OAuthState } from '../models/OAuthState.js';
import { SocialAccount } from '../models/SocialAccount.js';
import { providerForConnect } from '../providers/index.js';
import { demoProvider } from '../providers/demo.js';
import { randomToken } from '../lib/crypto.js';
import { logger } from '../lib/logger.js';

const router = Router();

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The platform goes back as `network`: the Expo dev server reads a `platform` query parameter as its own.
function backToApp(res, appRedirect, params) {
  const sep = appRedirect.includes('?') ? '&' : '?';
  const url = `${appRedirect}${sep}${new URLSearchParams(params)}`;
  // A tiny page as well as the redirect, in case the browser does not follow custom schemes automatically.
  res
    .status(302)
    .set('Location', url)
    .type('html')
    .send(`<!doctype html><meta name="viewport" content="width=device-width"><p style="font-family:sans-serif">Returning to Socallpost… <a href="${escapeHtml(url)}">Tap here if nothing happens</a>.</p>`);
}

function errorPage(res, status, message) {
  res.status(status).type('html').send(`<!doctype html><meta name="viewport" content="width=device-width"><p style="font-family:sans-serif">${escapeHtml(message)}</p>`);
}

// Atomically marks a state as used so a callback can never be replayed.
const consumeState = (state, platform) =>
  OAuthState.findOneAndUpdate({ state: String(state || ''), platform, used: false, expiresAt: { $gt: new Date() } }, { used: true }, { returnDocument: 'after' });

router.get('/callback/:platform', async (req, res) => {
  const { platform } = req.params;
  if (!PLATFORMS.includes(platform)) return errorPage(res, 404, 'Unknown platform');
  const st = await consumeState(req.query.state, platform);
  if (!st) return errorPage(res, 400, 'This sign-in link has expired. Go back to Socallpost and try again.');

  const fail = (message) => backToApp(res, st.appRedirect, { status: 'error', network: platform, pageId: String(st.page), message });
  if (req.query.error) return fail(String(req.query.error_description || req.query.error).slice(0, 200));
  if (!req.query.code) return fail('No authorization code was returned');

  const provider = st.demo ? demoProvider(platform) : providerForConnect(platform);
  if (!provider || Boolean(provider.demo) !== st.demo) return fail('This platform is no longer available');

  try {
    const tokens = await provider.exchangeCode({ code: String(req.query.code), codeVerifier: st.codeVerifier, redirectUri: `${config.publicUrl}/oauth/callback/${platform}` });
    const profile = await provider.fetchProfile({ ...tokens, handle: st.demoHandle });

    let account = await SocialAccount.findOne({ page: st.page, platform }).select('+accessTokenEnc +refreshTokenEnc');
    if (!account) account = new SocialAccount({ owner: st.owner, page: st.page, platform });
    Object.assign(account, {
      externalId: profile.externalId,
      username: profile.username,
      displayName: profile.displayName,
      avatarUrl: profile.avatarUrl,
      profileUrl: profile.profileUrl,
      stats: profile.stats,
      scopes: tokens.scopes,
      demo: st.demo,
      status: 'active',
      lastError: undefined,
      lastSyncedAt: new Date(),
    });
    account.refreshTokenEnc = undefined;
    account.setTokens(tokens);
    await account.save();
    backToApp(res, st.appRedirect, { status: 'success', network: platform, pageId: String(st.page), accountId: account.id });
  } catch (err) {
    logger.warn({ platform, err: err.message }, 'oauth callback failed');
    fail(`Could not link ${PLATFORM_RULES[platform].label}: ${err.message}`.slice(0, 300));
  }
});

// A CSP source for the app's redirect URL: the origin for http(s), the scheme for app links such as socallpost://.
function cspSource(url) {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) ? u.origin : u.protocol;
  } catch {
    return '';
  }
}

// Demo consent screen, used only for platforms without developer keys while demo mode is on.
router.get('/demo/:platform', async (req, res) => {
  const { platform } = req.params;
  if (!config.demoMode || !PLATFORMS.includes(platform)) return errorPage(res, 404, 'Not found');
  const st = await OAuthState.findOne({ state: String(req.query.state || ''), platform, demo: true, used: false, expiresAt: { $gt: new Date() } });
  if (!st) return errorPage(res, 400, 'This link has expired. Go back to Socallpost and try again.');
  const label = PLATFORM_RULES[platform].label;
  // Browsers apply form-action to every redirect after the form is sent, and this form ends with a redirect
  // back to the app (socallpost://, exp:// or the web build). Allow that one target, or the link never completes.
  res.set('Content-Security-Policy', `default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; form-action 'self' ${cspSource(st.appRedirect)}`);
  res.type('html').send(`<!doctype html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Link ${label} (demo)</title>
<style>
body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#0f0f1a;color:#eee;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:16px}
.card{background:#1b1b2e;border-radius:16px;padding:24px;max-width:380px;width:100%}
h1{font-size:20px;margin:0 0 8px}p{color:#aab;font-size:14px;line-height:1.5}
label{font-size:13px;color:#aab}input{width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #333;background:#111;color:#fff;font-size:16px;margin:6px 0 16px}
button{width:100%;padding:13px;border:0;border-radius:10px;font-size:16px;font-weight:600;margin-top:8px}
.ok{background:#6C5CE7;color:#fff}.no{background:transparent;color:#aab;border:1px solid #333}
.tag{display:inline-block;background:#332a00;color:#ffd54a;border-radius:6px;padding:2px 8px;font-size:12px;margin-bottom:12px}
</style></head><body><form class="card" method="post" action="${escapeHtml(`/oauth/demo/${platform}`)}">
<span class="tag">DEMO MODE</span>
<h1>Link ${label} to Socallpost</h1>
<p>${label} developer keys are not set on this server, so this is a practice connection. Nothing is posted to the real ${label}. Add the keys to link a real account.</p>
<input type="hidden" name="state" value="${escapeHtml(st.state)}">
<label for="handle">Account name to show</label>
<input id="handle" name="handle" value="my.${platform}.page" maxlength="30" autocomplete="off">
<button class="ok" name="action" value="approve">Allow</button>
<button class="no" name="action" value="deny">Cancel</button>
</form></body></html>`);
});

router.post('/demo/:platform', express.urlencoded({ extended: false, limit: '4kb' }), async (req, res) => {
  const { platform } = req.params;
  if (!config.demoMode || !PLATFORMS.includes(platform)) return errorPage(res, 404, 'Not found');
  const handle = String(req.body.handle || '').slice(0, 30);
  const st = await OAuthState.findOneAndUpdate(
    { state: String(req.body.state || ''), platform, demo: true, used: false, expiresAt: { $gt: new Date() } },
    { demoHandle: handle },
    { returnDocument: 'after' },
  );
  if (!st) return errorPage(res, 400, 'This link has expired. Go back to Socallpost and try again.');
  const q = req.body.action === 'approve' ? { code: randomToken(16), state: st.state } : { error: 'access_denied', error_description: 'You cancelled linking', state: st.state };
  res.redirect(303, `/oauth/callback/${platform}?${new URLSearchParams(q)}`);
});

export default router;
