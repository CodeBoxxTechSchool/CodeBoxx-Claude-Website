// What the theater and the booth screens share around the picture: the title cards between films,
// the glow behind the screen, the sound chip, full screen and keeping the display awake.
export function dressScreen(root, projector, t) {
  const $ = (name) => root.querySelector(`[data-${name}]`);
  const card = $('card');
  const note = $('card-note');
  const link = $('card-link');
  const unmute = $('unmute');

  projector.addEventListener('film', ({ detail }) => {
    const { film, index, films } = projector;
    if (detail.card) {
      $('card-count').textContent = `${index + 1} / ${films.length}`;
      $('card-title').textContent = film.name;
    }
    card.classList.toggle('is-blank', !detail.card);
    card.classList.add('is-up');
    note.hidden = link.hidden = true;
    $('wait').hidden = true;
    $('halo').style.backgroundImage = `url("${film.still}")`;
  });
  projector.addEventListener('picture', () => card.classList.remove('is-up'));
  projector.addEventListener('waiting', ({ detail }) => {
    $('wait').hidden = !detail.on;
  });
  const trouble = (text) => {
    $('wait').hidden = true;
    card.classList.remove('is-blank');
    card.classList.add('is-up');
    note.textContent = text;
    note.hidden = false;
  };
  projector.addEventListener('skip', () => trouble(t.skipped));
  projector.addEventListener('dark', () => {
    trouble(projector.unattended ? t.waitingForNetwork : t.dark);
    link.hidden = projector.unattended;
    link.href = Object.values(projector.film.vimeo)[0];
  });
  // The browser refused the sound: one tap on the picture's button turns it on.
  projector.addEventListener('state', () => {
    unmute.hidden = !(projector.sound && projector.muted);
  });
  unmute.addEventListener('click', () => projector.setMuted(false));
}

// Swipe the picture for the previous or the next film; a tap or a click is `onTap`.
export function swipe(surface, screen, { onTap, onSwipe }) {
  let start = null;
  surface.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    start = { x: e.clientX, y: e.clientY };
    surface.setPointerCapture(e.pointerId);
  });
  surface.addEventListener('pointermove', (e) => {
    if (!start) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) > 8) screen.style.setProperty('--pull', `${dx * 0.35}px`);
  });
  const end = (e) => {
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    start = null;
    screen.style.removeProperty('--pull');
    if (e.type === 'pointercancel') return;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) onSwipe(dx < 0 ? 1 : -1);
    else if (Math.hypot(dx, dy) < 9) onTap(e);
  };
  surface.addEventListener('pointerup', end);
  surface.addEventListener('pointercancel', end);
}

// Full screen, or its look-alike on iPhones, where only Apple's own player may fill the screen.
export function cinema(root, onChange) {
  const real = Boolean(root.requestFullscreen);
  let faked = false;
  const active = () => faked || document.fullscreenElement === root;
  const changed = () => {
    root.toggleAttribute('data-cinema', active());
    document.documentElement.classList.toggle('ft-locked', faked);
    onChange?.(active());
  };
  const fake = (on) => {
    faked = on;
    changed();
  };
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) faked = false;
    changed();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && faked) fake(false);
  });
  return {
    active,
    fake,
    get faked() {
      return faked;
    },
    async toggle() {
      if (document.fullscreenElement) return document.exitFullscreen();
      if (faked) return fake(false);
      if (!real) return fake(true);
      return root.requestFullscreen({ navigationUI: 'hide' }).catch(() => fake(true));
    },
  };
}

// The controls over a full-screen picture show themselves when somebody moves, then leave.
export function wakeful(root, delay = 2800) {
  let timer;
  const sleep = () => root.removeAttribute('data-awake');
  const wake = () => {
    root.setAttribute('data-awake', '');
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (root.querySelector('[data-deck]')?.matches(':hover, :has(:focus-visible)')) wake();
      else sleep();
    }, delay);
  };
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') wake();
  });
  root.addEventListener('focusin', wake);
  document.addEventListener('keydown', wake);
  return { wake, sleep, awake: () => root.hasAttribute('data-awake') };
}

// A TV or a tablet must not fall asleep in the middle of a film.
export function stayAwake(projector) {
  let lock = null;
  const update = async () => {
    if (projector.wanted && !document.hidden && !lock) {
      lock = await navigator.wakeLock?.request('screen').catch(() => null);
      lock?.addEventListener('release', () => {
        lock = null;
      });
    } else if (!projector.wanted && lock) lock.release();
  };
  projector.addEventListener('state', update);
  document.addEventListener('visibilitychange', update);
}
