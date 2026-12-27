// The theater's reel: the films' posters on a curved wall around the visitor, in an endless loop.
// Drag it, swipe it, push it with a trackpad, use its arrows or the arrow keys; pick a poster to
// play the film. With reduced motion the wall is flat and moves without animation.
import { distance, wrap } from '../../lib/forgeTheater.js';

export function createReel(root, { onPick }) {
  const list = root.querySelector('ul');
  const items = [...list.children];
  const cards = items.map((li) => li.querySelector('button'));
  const n = items.length;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let position = 0;
  let target = 0;
  let spacing = 1;
  let radius = 1;
  let frame = 0;
  let last = 0;
  let drag = null;
  let dropped = -1000;

  function measure() {
    const width = cards[0].offsetWidth;
    spacing = width * 1.09;
    radius = Math.max(width * 3.1, root.clientWidth * 0.46);
    draw();
  }
  function draw() {
    const front = wrap(Math.round(position), n);
    items.forEach((li, i) => {
      const d = distance(i, position, n);
      const angle = (d * spacing) / radius;
      const seen = Math.abs(angle) < 1.2 && Math.abs(d) < n / 2 - 0.5;
      li.style.visibility = seen ? '' : 'hidden';
      if (seen) {
        // On the inside of a cylinder: the sides come closer and turn to face the visitor.
        li.style.transform = calm.matches
          ? `translateX(${d * spacing}px)`
          : `translateX(${Math.sin(angle) * radius}px) translateZ(${(1 - Math.cos(angle)) * radius}px) rotateY(${-angle}rad)`;
        li.style.setProperty('--near', Math.max(0, 1 - Math.abs(d)).toFixed(3));
      }
      cards[i].tabIndex = i === front ? 0 : -1;
    });
  }
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    position += (target - position) * (1 - Math.exp(-dt * 8));
    if (Math.abs(target - position) < 0.002) position = target;
    draw();
    frame = position === target ? 0 : requestAnimationFrame(tick);
  }
  function go(to) {
    target = to;
    if (calm.matches) {
      position = target;
      draw();
    } else if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  const turn = (by) => go(Math.round(target) + by);
  const center = (i) => go(Math.round(target) + distance(i, Math.round(target), n));

  list.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    drag = { x: e.clientX, from: position, at: e.clientX, time: e.timeStamp, speed: 0 };
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 7) return;
    drag.moved = true;
    root.classList.add('is-dragged');
    const dt = Math.max(1, e.timeStamp - drag.time);
    drag.speed = drag.speed * 0.6 + ((e.clientX - drag.at) / dt) * 0.4;
    drag.at = e.clientX;
    drag.time = e.timeStamp;
    position = target = drag.from - dx / spacing;
    draw();
  });
  const drop = (e) => {
    if (!drag) return;
    const { moved, speed, time } = drag;
    drag = null;
    root.classList.remove('is-dragged');
    if (!moved) return;
    // A flick carries on for a few posters, then the reel settles on one.
    const push = e.timeStamp - time < 80 ? (speed * 260) / spacing : 0;
    go(Math.round(position - Math.max(-5, Math.min(5, push))));
    dropped = performance.now();
  };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  list.addEventListener('dragstart', (e) => e.preventDefault());

  let settle;
  root.addEventListener(
    'wheel',
    (e) => {
      const push = e.shiftKey ? e.deltaY || e.deltaX : e.deltaX;
      if (!e.shiftKey && Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      go(target + push / spacing);
      clearTimeout(settle);
      settle = setTimeout(() => go(Math.round(target)), 140);
    },
    { passive: false }
  );
  list.addEventListener('keydown', (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    e.stopPropagation();
    const i = wrap(cards.indexOf(document.activeElement) + by, n);
    center(i);
    items[i].style.visibility = '';
    cards[i].focus({ preventScroll: true });
  });
  list.addEventListener('click', (e) => {
    const i = cards.indexOf(e.target.closest('button'));
    // The click that ends a drag picks nothing.
    if (i < 0 || performance.now() - dropped < 60) return;
    center(i);
    onPick(i);
  });
  root.querySelector('[data-reel-previous]').addEventListener('click', () => turn(-1));
  root.querySelector('[data-reel-next]').addEventListener('click', () => turn(1));

  new ResizeObserver(measure).observe(root);
  calm.addEventListener('change', draw);
  measure();
  // The wall arrives with a short spin the first time it is seen.
  if (!calm.matches) {
    position = -5;
    draw();
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      go(target);
    });
    seen.observe(root);
  }

  return {
    center,
    // The film on the big screen, marked on its poster.
    mark(i) {
      cards.forEach((card, j) =>
        j === i ? card.setAttribute('aria-current', 'true') : card.removeAttribute('aria-current')
      );
      center(i);
    },
  };
}
