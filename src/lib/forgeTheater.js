// The rules of the Forge theater (/crewkit-forge-20/theater): which films are in a reel, which
// version of a film suits a screen, and how a booth screen's settings travel in its link. No DOM
// here, so src/lib/test/forgeTheater.test.js can check all of it. The films themselves are listed
// in src/data/forge-theater.json; the player is src/components/theater/projector.js.

// '16:9' -> 1.777…
export function ratioOf(shape) {
  const [w, h] = shape.split(':').map(Number);
  return w / h;
}

// Any way of writing a Vimeo address, unlisted videos' private hash included:
// vimeo.com/123/abc, vimeo.com/123?h=abc, player.vimeo.com/video/123?h=abc.
export function parseVimeo(link) {
  const m = /vimeo\.com\/(?:video\/)?(\d+)(?:\/([0-9a-f]+))?(?:\?(.*))?$/i.exec(link || '');
  if (!m) return null;
  return { id: m[1], hash: m[2] || new URLSearchParams(m[3] || '').get('h') || null };
}

// dnt: Vimeo sets no tracking cookie. autopause: off, or the film and the ambiance behind it would
// stop each other.
export function embedUrl(link, params = {}) {
  const { id, hash } = parseVimeo(link);
  const q = new URLSearchParams();
  if (hash) q.set('h', hash);
  for (const [k, v] of Object.entries({ dnt: 1, autopause: 0, playsinline: 1, ...params }))
    q.set(k, String(v));
  return `https://player.vimeo.com/video/${id}?${q}`;
}

// The size a picture of this shape takes inside a box, whole and undistorted.
export function fit(shape, width, height) {
  const r = ratioOf(shape);
  const w = Math.min(width, height * r);
  return { width: Math.round(w), height: Math.round(w / r) };
}

// The version of a film that fills the most of a screen. `wanted` ('16:9', '9:16', '4:5') asks for
// the version closest to that shape instead of the screen's own.
export function bestShape(shapes, width, height, wanted = 'auto') {
  const [w, h] = wanted === 'auto' ? [width, height] : [ratioOf(wanted) * 1000, 1000];
  let best = shapes[0];
  let area = 0;
  for (const shape of shapes) {
    const size = fit(shape, w, h);
    if (size.width * size.height > area * 1.01) {
      best = shape;
      area = size.width * size.height;
    }
  }
  return best;
}

export const wrap = (i, n) => ((i % n) + n) % n;

// How far film i is from the reel's position, the short way round the loop.
export function distance(i, position, n) {
  const d = wrap(i - position, n);
  return d > n / 2 ? d - n : d;
}

// The films of a reel, in the list's order: 'all', a kind ('story', 'minute'), a length ('30', '15')
// or a hand-picked list of ids ('founder,hardware-30'), which keeps the order it was picked in.
export function reelOf(films, reel = 'all') {
  const picked =
    reel === 'all'
      ? films
      : reel === '30' || reel === '15'
        ? films.filter((f) => f.kind === 'clip' && f.id.endsWith('-' + reel))
        : films.some((f) => f.kind === reel)
          ? films.filter((f) => f.kind === reel)
          : reel
              .split(',')
              .map((id) => films.find((f) => f.id === id))
              .filter(Boolean);
  return picked.length ? picked : films;
}

export const SHAPES = ['auto', '16:9', '4:5', '9:16'];
export const TURNS = [0, 90, 270];
export const SCREEN_DEFAULTS = { reel: 'all', shape: 'auto', sound: false, repeat: false, turn: 0 };

// A booth screen's settings as a link, and back. Only what differs from the defaults is written.
export function screenQuery(settings) {
  const s = { ...SCREEN_DEFAULTS, ...settings };
  const q = [];
  if (s.reel !== 'all') q.push('reel=' + s.reel.split(',').map(encodeURIComponent).join(','));
  if (s.shape !== 'auto') q.push('shape=' + s.shape.replace(':', 'x'));
  if (s.sound) q.push('sound=on');
  if (s.repeat) q.push('repeat=one');
  if (s.turn) q.push('turn=' + s.turn);
  return q.length ? '?' + q.join('&') : '';
}
export function readScreenQuery(search) {
  const q = new URLSearchParams(search);
  const shape = (q.get('shape') || 'auto').replace('x', ':');
  const turn = Number(q.get('turn'));
  return {
    reel: q.get('reel') || 'all',
    shape: SHAPES.includes(shape) ? shape : 'auto',
    sound: q.get('sound') === 'on',
    repeat: q.get('repeat') === 'one',
    turn: TURNS.includes(turn) ? turn : 0,
  };
}

// 65 -> "1:05"
export function clock(seconds) {
  const s = Math.max(0, Math.round(seconds || 0));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
// 65 -> "PT1M5S", schema.org's way of writing a length.
export const isoLength = (seconds) => `PT${Math.floor(seconds / 60)}M${Math.round(seconds % 60)}S`;

// Everything wrong with the list, in plain words: an empty array means it is good to publish. The
// deploy runs this (the test suite), so a typo in the list stops there instead of on the site.
export function problems({ ambiance, films }, posterExists = () => true) {
  const out = [];
  const seen = new Map();
  const checkLinks = (name, vimeo) => {
    const shapes = Object.keys(vimeo || {});
    if (!shapes.length) out.push(`${name}: no Vimeo link`);
    for (const shape of shapes) {
      if (!/^\d+:\d+$/.test(shape))
        out.push(`${name}: "${shape}" is not a shape like "16:9", "9:16" or "4:5"`);
      const video = parseVimeo(vimeo[shape]);
      if (!video) out.push(`${name}: "${vimeo[shape]}" is not a Vimeo link`);
      else if (seen.has(video.id))
        out.push(`${name}: the ${shape} link is already used by ${seen.get(video.id)}`);
      else seen.set(video.id, name);
    }
  };
  if (ambiance?.vimeo) checkLinks('ambiance', { '16:9': ambiance.vimeo });
  const ids = new Set();
  films.forEach((film, i) => {
    const name = film.id || `film ${i + 1}`;
    if (!/^[a-z0-9-]+$/.test(film.id || ''))
      out.push(`${name}: needs an id made of lowercase letters, digits and hyphens`);
    if (ids.has(film.id)) out.push(`${name}: this id is used twice`);
    ids.add(film.id);
    for (const lang of ['en', 'fr']) if (!film.title?.[lang]) out.push(`${name}: no ${lang} title`);
    if (!KINDS.includes(film.kind))
      out.push(`${name}: kind must be one of ${KINDS.join(', ')}, not "${film.kind}"`);
    if (film.poster && !posterExists(film.poster)) out.push(`${name}: no poster "${film.poster}"`);
    checkLinks(name, film.vimeo);
  });
  return out;
}
export const KINDS = ['story', 'minute', 'clip'];
