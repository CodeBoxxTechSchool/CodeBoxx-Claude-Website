// Cloudflare Turnstile's script, loaded only once a form needs it (useTurnstile.js).

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const LOAD_TIMEOUT_MS = 20000;

// Public by design: the secret half is the relay's TURNSTILE_SECRET_KEY.
export const TURNSTILE_SITE_KEY =
  import.meta.env.PUBLIC_TURNSTILE_SITE_KEY || '0x4AAAAAAHHta0sCfiV5-Cga';

let loading = null;

/**
 * Resolves to Cloudflare's `turnstile` object. The script is added once for all the forms on the
 * page; after a failure, the next call tries again.
 */
export function loadTurnstile() {
  loading ??= addScript().catch((err) => {
    loading = null;
    throw err;
  });
  return loading;
}

function addScript() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      reject(new Error('Turnstile did not load'));
    };
    const timer = setTimeout(fail, LOAD_TIMEOUT_MS);
    script.src = SCRIPT_URL;
    script.async = true;
    script.onerror = fail;
    script.onload = () => {
      if (!window.turnstile) return fail();
      clearTimeout(timer);
      resolve(window.turnstile);
    };
    document.head.append(script);
  });
}
