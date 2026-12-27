import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  bestShape,
  clock,
  distance,
  embedUrl,
  fit,
  isoLength,
  parseVimeo,
  problems,
  readScreenQuery,
  reelOf,
  screenQuery,
  wrap,
} from '../forgeTheater.js';

const at = (path) => new URL('../../../' + path, import.meta.url);
const list = JSON.parse(readFileSync(at('src/data/forge-theater.json'), 'utf8'));
const poster = (name) =>
  ['', '-sm'].every((size) => existsSync(at(`public/assets/forge/theater/${name}${size}.webp`)));

test('the published list of films is complete and has no typo', () => {
  assert.deepEqual(problems(list, poster), []);
  assert.ok(list.films.length > 0);
});

test('a mistake in the list is reported in plain words', () => {
  const film = {
    id: 'one',
    kind: 'clip',
    title: { en: 'One', fr: 'Un' },
    vimeo: { '16:9': 'https://vimeo.com/1/a' },
  };
  assert.deepEqual(problems({ films: [film] }), []);
  const bad = problems(
    {
      films: [
        film,
        { ...film, vimeo: { '16:9': 'https://vimeo.com/1/b' } },
        { id: 'Two!', kind: 'film', title: { en: 'Two' }, poster: 'x', vimeo: { wide: 'youtube' } },
        { id: 'three', kind: 'clip', title: { en: 'Three', fr: 'Trois' } },
      ],
    },
    () => false
  );
  assert.deepEqual(bad, [
    'one: this id is used twice',
    'one: the 16:9 link is already used by one',
    'Two!: needs an id made of lowercase letters, digits and hyphens',
    'Two!: no fr title',
    'Two!: kind must be one of story, minute, clip, not "film"',
    'Two!: no poster "x"',
    'Two!: "wide" is not a shape like "16:9", "9:16" or "4:5"',
    'Two!: "youtube" is not a Vimeo link',
    'three: no Vimeo link',
  ]);
});

test('Vimeo links are read however they were copied, private hash included', () => {
  const video = { id: '1253859913', hash: '8f591b4973' };
  for (const link of [
    'https://vimeo.com/1253859913/8f591b4973',
    'https://vimeo.com/1253859913/8f591b4973?share=copy',
    'https://vimeo.com/1253859913?h=8f591b4973',
    'https://player.vimeo.com/video/1253859913?h=8f591b4973&badge=0',
  ])
    assert.deepEqual(parseVimeo(link), video, link);
  assert.deepEqual(parseVimeo('https://vimeo.com/76979871'), { id: '76979871', hash: null });
  assert.equal(parseVimeo('https://youtu.be/abc'), null);
  assert.equal(parseVimeo(undefined), null);
  assert.equal(
    embedUrl('https://vimeo.com/1/ab', { controls: 0 }),
    'https://player.vimeo.com/video/1?h=ab&dnt=1&autopause=0&playsinline=1&controls=0'
  );
});

test('each screen gets the version of the film that fills it best', () => {
  const all = ['16:9', '4:5', '9:16'];
  assert.equal(bestShape(all, 1920, 1080), '16:9'); // a TV
  assert.equal(bestShape(all, 1080, 1920), '9:16'); // a TV hung upright
  assert.equal(bestShape(all, 390, 844), '9:16'); // a phone, full screen
  assert.equal(bestShape(all, 844, 390), '16:9'); // the same phone, turned
  assert.equal(bestShape(all, 366, 450), '4:5'); // a phone, inside the page
  assert.equal(bestShape(all, 768, 900), '4:5'); // a tablet
  // Without a reframed version, the closest there is.
  assert.equal(bestShape(['16:9'], 390, 844), '16:9');
  assert.equal(bestShape(['16:9', '4:5'], 390, 844), '4:5');
  // Asked for by name on the booth's controls.
  assert.equal(bestShape(all, 1920, 1080, '9:16'), '9:16');
  assert.equal(bestShape(['16:9', '4:5'], 1920, 1080, '9:16'), '4:5');
  assert.deepEqual(fit('16:9', 1000, 1000), { width: 1000, height: 563 });
  assert.deepEqual(fit('9:16', 1000, 1000), { width: 563, height: 1000 });
});

test('the reel is a loop: the last film leads to the first', () => {
  assert.equal(wrap(19, 19), 0);
  assert.equal(wrap(-1, 19), 18);
  assert.equal(distance(0, 18, 19), 1);
  assert.equal(distance(18, 0, 19), -1);
  assert.equal(distance(5, 5, 19), 0);
});

test('a reel is every film, a kind, a length or a hand-picked list', () => {
  const ids = (reel) => reelOf(list.films, reel).map((f) => f.id);
  assert.equal(ids('all').length, list.films.length);
  assert.ok(ids('30').length && ids('30').every((id) => id.endsWith('-30')));
  assert.ok(ids('15').length && ids('15').every((id) => id.endsWith('-15')));
  assert.ok(reelOf(list.films, 'story').every((f) => f.kind === 'story'));
  const [a, b] = ids('all');
  assert.deepEqual(ids(`${b},${a},nothing`), [b, a]);
  // A link to films since taken off the list still plays something.
  assert.equal(ids('gone').length, list.films.length);
});

test('a booth screen’s settings survive the trip through its link', () => {
  assert.equal(screenQuery({}), '');
  const settings = {
    reel: 'founder,hardware-30',
    shape: '9:16',
    sound: true,
    repeat: true,
    turn: 90,
  };
  const query = screenQuery(settings);
  assert.equal(query, '?reel=founder,hardware-30&shape=9x16&sound=on&repeat=one&turn=90');
  assert.deepEqual(readScreenQuery(query), settings);
  assert.deepEqual(readScreenQuery('?shape=round&turn=45&sound=yes'), {
    reel: 'all',
    shape: 'auto',
    sound: false,
    repeat: false,
    turn: 0,
  });
});

test('lengths', () => {
  assert.equal(clock(366), '6:06');
  assert.equal(clock(15), '0:15');
  assert.equal(clock(undefined), '0:00');
  assert.equal(isoLength(366), 'PT6M6S');
});
