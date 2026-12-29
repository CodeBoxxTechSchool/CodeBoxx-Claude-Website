import React from 'react';
import { loadTurnstile, TURNSTILE_SITE_KEY } from './turnstile';

const WAIT_MS = 20000;
// The narrowest Cloudflare's flexible widget gets; the compact one is 150px.
const FLEXIBLE_MIN_WIDTH = 300;

/**
 * Cloudflare Turnstile for one form. `boxRef` goes on the empty element the widget is drawn in.
 * start() begins the check ahead of the submit; getPass() resolves to the pass to send as
 * turnstileToken, or to null when there is none (script or widget error, or no answer in 20 s, not
 * counting the time the visitor is being asked to click). discard() removes the widget: a pass
 * works once, so call it after every post. `action` must be the one the relay expects.
 */
export function useTurnstile(action, language) {
  const boxRef = React.useRef(null);
  const currentRef = React.useRef(null);

  const discard = React.useCallback(() => {
    const check = currentRef.current;
    if (!check) return;
    currentRef.current = null;
    clearTimeout(check.timer);
    check.settle(null);
    if (check.widget) window.turnstile.remove(check.widget);
  }, []);
  React.useEffect(() => discard, [discard]);

  const start = () => {
    if (currentRef.current) return currentRef.current;
    const check = { widget: null, waiting: false, interactive: false, timer: null };
    check.pass = new Promise((resolve) => {
      check.settle = resolve;
    });
    currentRef.current = check;
    // A discarded check's late callbacks must not touch the one that replaced it.
    const drop = () => {
      if (currentRef.current === check) discard();
    };
    check.setTimer = () => {
      clearTimeout(check.timer);
      if (check.waiting && !check.interactive) check.timer = setTimeout(drop, WAIT_MS);
    };
    const setInteractive = (interactive) => {
      check.interactive = interactive;
      check.setTimer();
    };
    loadTurnstile()
      .then((turnstile) => {
        if (currentRef.current !== check) return;
        check.widget = turnstile.render(boxRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action,
          language,
          theme: 'dark',
          size: boxRef.current.clientWidth < FLEXIBLE_MIN_WIDTH ? 'compact' : 'flexible',
          appearance: 'interaction-only',
          'response-field': false,
          retry: 'never',
          'refresh-expired': 'never',
          callback: check.settle,
          'before-interactive-callback': () => setInteractive(true),
          'after-interactive-callback': () => setInteractive(false),
          'expired-callback': drop,
          'error-callback': drop,
          'unsupported-callback': drop,
        });
      })
      .catch(drop);
    return check;
  };

  const getPass = async () => {
    const check = start();
    check.waiting = true;
    check.setTimer();
    const pass = await check.pass;
    check.waiting = false;
    clearTimeout(check.timer);
    return pass;
  };

  return { boxRef, start, getPass, discard };
}
