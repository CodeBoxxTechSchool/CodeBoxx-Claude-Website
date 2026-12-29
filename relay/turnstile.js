// Cloudflare Turnstile: checks the pass (turnstileToken) the browser got before submitting a form.

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
// Cloudflare's own limit.
const MAX_TOKEN_LENGTH = 2048;
// Cloudflare's published test secrets: their answers have no action and another hostname.
const TEST_SECRET = /^[123]x0{31}AA$/;
const SECRET_ERRORS = ['invalid-input-secret', 'missing-input-secret'];

/**
 * Returns a form's bot check, for submission() in server.js: takes the browser's body and the
 * config, and resolves to null for a valid pass, or to the answer that refuses the submission. A
 * pass must come from a widget with the same `action`, on the site's own host. 403: the pass is
 * refused; 503: no pass can be checked for now.
 */
export function turnstileCheck(action) {
  return async ({ turnstileToken: token }, config) => {
    const { turnstileSecretKey: secret, siteUrl = 'https://codeboxx.ai' } = config;
    if (!secret) return unavailable('no-secret');
    if (token === undefined || token === null || token === '') return refused('missing');
    if (typeof token !== 'string' || token.length > MAX_TOKEN_LENGTH) return refused('malformed');

    const answer = await verify(secret, token, config);
    if (!answer) return unavailable('unavailable');
    const codes = errorCodes(answer);
    if (codes.some((code) => SECRET_ERRORS.includes(code))) return unavailable('bad-secret');
    if (codes.includes('internal-error')) return unavailable('unavailable');
    if (answer.success !== true) return refused(codes.join(',') || 'refused');
    if (TEST_SECRET.test(secret)) return null;
    if (answer.action !== action) return refused('action-mismatch');
    if (answer.hostname !== new URL(siteUrl).hostname) return refused('hostname-mismatch');
    return null;
  };
}

const refused = (why) => ({
  status: 403,
  note: `bot-check=${why}`,
  body: { errors: ['turnstile'] },
});
const unavailable = (why) => ({ status: 503, note: `bot-check=${why}` });

// Cloudflare's answer, or null when there is none to rely on.
async function verify(secret, token, { turnstileTimeoutMs = 4000, fetch = globalThis.fetch }) {
  try {
    const res = await fetch(VERIFY_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret, response: token }),
      redirect: 'manual',
      // With the portal's 10 s, stays under the 15 s nginx and the browser wait.
      signal: AbortSignal.timeout(turnstileTimeoutMs),
    });
    // A wrong secret is a 400 with the same JSON, whose error codes say so.
    if (res.status !== 200 && res.status !== 400) {
      await res.body?.cancel();
      return null;
    }
    const answer = await res.json();
    if (res.status === 400 && answer?.success !== false) return null;
    return typeof answer?.success === 'boolean' ? answer : null;
  } catch {
    return null;
  }
}

// They go to the log, so only what looks like a code, and a few at most.
function errorCodes(answer) {
  const codes = answer['error-codes'];
  if (!Array.isArray(codes)) return [];
  return codes.filter((code) => /^[a-z0-9-]{1,40}$/.test(code)).slice(0, 3);
}
