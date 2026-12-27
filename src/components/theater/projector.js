// The projector of the Forge theater: plays a reel of Vimeo films, one after the other and round
// again, in the version that suits the screen it is on. Used by the theater's room (Theater.astro)
// and by the booth screens (ForgeScreen.astro), which draw everything around the picture from the
// events below.
//
//   film     a film is about to be shown: the lights go down (`card`: with its title)
//   picture  the film is on the screen: the lights come up
//   time     playback moved on
//   state    playing, paused, sound or repeat changed
//   waiting  the connection is slower than the film (`on`)
//   skip     a film could not be played; the next one follows
//   dark     nothing can be played at all
import Player from '@vimeo/player';
import { bestShape, embedUrl, fit, parseVimeo, wrap } from '../../lib/forgeTheater.js';

const BLACKOUT = 320; // ms: .ft-card's fade in _forge-theater.scss
const CARD = 1300; // ms: the least time a film's title stays up
const PATIENCE = 15000; // ms: how long Vimeo has to answer

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const deadline = (promise, ms) =>
  Promise.race([
    promise,
    wait(ms).then(() => {
      throw new Error('no answer');
    }),
  ]);

// Vimeo's player without its own buttons and titles: the theater has its own.
const PLAIN = { controls: false, title: false, byline: false, portrait: false, badge: false };
const asNumbers = (options) =>
  Object.fromEntries(Object.entries(options).map(([k, v]) => [k, Number(v)]));

export class Projector extends EventTarget {
  // box: the space there is for a picture. screen: the element sized to the picture inside it.
  // mount: where the player goes. unattended: a booth screen, where nobody is there to press play.
  constructor({ box, screen, mount, films, unattended = false }) {
    super();
    Object.assign(this, { box, screen, mount, films, unattended });
    this.index = 0;
    this.sound = true; // meant to be heard
    this.muted = false; // what is really heard, which the browser decides
    this.refused = false; // the browser said no to the sound: ask again at the visitor's next click on it
    this.asks = 0;
    this.repeat = false;
    this.asked = 'auto';
    this.wanted = false; // meant to be playing, whatever the player is doing right now
    this.rolling = false; // the player's events are about the film just asked for, not the last one
    this.time = 0;
    this.length = 0;
    this.run = 0; // each show() makes the unfinished ones before it stop
    this.failures = 0;
    this.progress = 0;

    let settle;
    new ResizeObserver(() => {
      this.size();
      clearTimeout(settle);
      settle = setTimeout(() => this.reframe(), 220);
    }).observe(box);
    setInterval(() => this.watch(), 4000);
  }

  get film() {
    return this.films[this.index];
  }
  emit(type, detail = {}) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  // ---- The picture's shape ----
  best() {
    const { clientWidth: w, clientHeight: h } = this.box;
    return bestShape(Object.keys(this.film.vimeo), w, h, this.asked);
  }
  size() {
    if (!this.shape) return;
    const { clientWidth: w, clientHeight: h } = this.box;
    if (!w || !h) return;
    const { width, height } = fit(this.shape, w, h);
    this.screen.style.width = width + 'px';
    this.screen.style.height = height + 'px';
  }
  // The screen changed (a phone turned, full screen): the same moment, in the version that fits.
  reframe() {
    if (this.shape && this.box.clientWidth && this.best() !== this.shape)
      this.show(this.index, { at: this.time, card: false, play: this.wanted });
  }
  setShape(asked) {
    this.asked = asked;
    this.reframe();
  }

  // ---- Films ----
  // Loads Vimeo's player ahead of time. Safari only lets a film be heard if the visitor's click
  // reaches a player that is already there.
  prepare(index) {
    if (this.player) return;
    this.index = wrap(index, this.films.length);
    this.open(this.film.vimeo[this.best()]);
    const { player } = this;
    this.ready.catch(() => player === this.player && this.drop());
  }
  // The visitor's click is handed to the player at once, silently and behind the title card: from
  // then on, the browser lets this player be heard.
  greet() {
    if (this.greeted || this.unattended || !this.player) return;
    this.greeted = true;
    this.player.setMuted(true).catch(() => {});
    this.player.play().catch(() => {});
  }
  async show(index, { at = 0, card = true, play = true } = {}) {
    const run = ++this.run;
    const late = () => run !== this.run;
    this.index = wrap(index, this.films.length);
    this.time = at;
    this.length = this.film.seconds || 0;
    this.wanted = play;
    this.lit = this.rolling = this.dark = this.trying = false;
    this.emit('film', { card });
    this.emit('state');
    const began = performance.now();
    const changing = this.shown;
    this.greet();
    setTimeout(
      () => !late() && !this.lit && !this.dark && this.emit('waiting', { on: true }),
      3000
    );
    try {
      await wait(changing ? BLACKOUT : 0);
      if (late()) return;
      this.shape = this.best();
      this.size();
      const fresh = await this.load(this.film.vimeo[this.shape]);
      if (late()) return;
      if (card) await wait(CARD - (performance.now() - began));
      if (late()) return;
      if (at > 0.5 || !fresh) await deadline(this.player.setCurrentTime(at), PATIENCE);
      if (late()) return;
      if (play && this.wanted) await this.start();
      else {
        await this.player.pause();
        this.light();
      }
    } catch (error) {
      if (!late()) this.fail(error);
    }
  }
  next() {
    return this.show(this.index + 1);
  }
  previous() {
    return this.show(this.index - 1);
  }
  // Another reel. The film on screen stays when the new reel has it.
  setFilms(films) {
    const at = films.findIndex((f) => f.id === this.film.id);
    this.films = films;
    if (at >= 0) {
      this.index = at;
      this.applyLoop();
    } else this.show(0);
  }

  open(link) {
    const frame = document.createElement('iframe');
    frame.src = embedUrl(link, asNumbers(PLAIN));
    frame.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
    frame.tabIndex = -1;
    this.mount.replaceChildren(frame);
    this.player = new Player(frame);
    this.link = link;
    this.listen(this.player);
    this.ready = this.player.ready();
  }
  // True when the film was put in a player that already ran another one.
  async load(link) {
    if (!this.player) this.open(link);
    try {
      await deadline(this.ready, PATIENCE);
    } catch (error) {
      this.drop();
      error.dark = true;
      throw error;
    }
    const change = this.shown || link !== this.link;
    if (change) {
      // One player for the whole reel: the browser's permission to play with sound is given to
      // it once, by the first click, and would be lost with it.
      const { id, hash } = parseVimeo(link);
      const url = `https://vimeo.com/${id}${hash ? '/' + hash : ''}`;
      // The look goes with each film, or Vimeo's own buttons could come back with the next one.
      const film = { url, ...PLAIN, dnt: true, autopause: false, playsinline: true };
      this.link = null;
      await deadline(this.player.loadVideo(film), PATIENCE);
      this.link = link;
    }
    this.mount.firstChild.title = this.film.name;
    this.shown = true;
    await this.applyLoop();
    return change;
  }
  drop() {
    this.mount.replaceChildren();
    this.player = this.link = null;
    this.greeted = this.shown = false;
  }
  applyLoop() {
    return this.player?.setLoop(this.repeat || this.films.length === 1).catch(() => {});
  }

  async start() {
    const sound = this.sound && !this.refused;
    const late = this.asking();
    this.rolling = true;
    this.progress = performance.now();
    this.tell(sound).catch(() => {});
    try {
      await deadline(this.player.play(), 5000);
    } catch (error) {
      if (late()) return;
      if (!sound) throw error;
      await this.tell(false);
      await deadline(this.player.play(), PATIENCE);
    }
    try {
      // The player may have muted itself for another reason than a refusal, so ask once more.
      if (sound && !late() && (await this.player.getMuted()) && !late()) await this.tell(true);
      await this.hear(late);
    } catch {
      this.trying = false; // The film plays: nothing to skip it for.
    }
    this.emit('state');
  }

  // ---- Sound ----
  // Late when something else was asked for since: another film, or the sound button again.
  asking() {
    const { run } = this;
    const ask = ++this.asks;
    return () => run !== this.run || ask !== this.asks;
  }
  // Both go out at once: Safari only takes them from inside a click.
  tell(sound) {
    this.trying = sound;
    const { player } = this;
    return Promise.all(
      sound ? [player.setMuted(false), player.setVolume(1)] : [player.setMuted(true)]
    );
  }
  // What is really heard, for the buttons to show. When a browser refuses the sound, Vimeo's player
  // mutes itself and reports that all went well, or the browser pauses the film.
  async hear(late) {
    if (late()) return;
    const muted = await this.player.getMuted();
    if (late()) return;
    this.heard(muted);
    if (!muted) {
      await wait(400);
      if (late()) return;
      if (this.wanted && (await this.player.getPaused()) && !late()) {
        await this.tell(false);
        await this.player.play();
        if (late()) return;
        this.heard(true);
      }
    }
    this.trying = false;
    this.refused = this.sound && this.muted;
  }
  heard(muted) {
    if (muted === this.muted) return;
    this.muted = muted;
    this.emit('state');
  }
  async setMuted(muted) {
    this.sound = !muted;
    this.refused = false;
    if (!this.player || !this.rolling) {
      // Between two films: the next one starts this way.
      this.muted = muted;
      this.emit('state');
      return;
    }
    const late = this.asking();
    try {
      const told = [this.tell(!muted)];
      if (!muted && this.wanted) told.push(this.player.play());
      await Promise.all(told);
      await this.hear(late);
    } catch {
      this.trying = false;
    }
    this.emit('state');
  }

  light() {
    if (this.lit) return;
    this.lit = true;
    this.emit('waiting', { on: false });
    this.emit('picture');
  }

  listen(player) {
    const on = (type, fn) =>
      player.on(type, (data) => {
        if (player === this.player && this.rolling) fn(data);
      });
    on('timeupdate', ({ seconds, duration }) => {
      if (seconds === this.time) return;
      this.time = seconds;
      this.length = duration;
      this.progress = performance.now();
      this.failures = 0;
      this.light();
      this.emit('time');
    });
    on('playing', () => {
      this.emit('waiting', { on: false });
    });
    on('volumechange', ({ volume, muted }) => this.heard(Boolean(muted) || volume === 0));
    on('pause', () => {
      // The browser's answer to a film that asks to be heard: see hear().
      if (this.trying) return;
      // Paused from outside (headphones unplugged, a media key). A booth screen starts again by
      // itself, see watch().
      if (this.lit && !this.unattended && this.length - this.time > 0.5) this.wanted = false;
      this.emit('state');
    });
    on('bufferstart', () => this.emit('waiting', { on: true }));
    on('bufferend', () => this.emit('waiting', { on: false }));
    on('ended', () => {
      if (this.repeat) this.show(this.index, { card: false });
      else this.next();
    });
  }

  // ---- Controls ----
  toggle() {
    if (this.dark) return this.show(this.index);
    this.wanted = !this.wanted;
    if (this.lit) {
      if (this.wanted) this.start().catch((error) => this.fail(error));
      else this.player.pause().catch(() => {});
    }
    return this.emit('state');
  }
  seek(seconds) {
    this.time = seconds;
    this.progress = performance.now();
    this.emit('time');
    return this.player?.setCurrentTime(seconds).catch(() => {});
  }
  setRepeat(repeat) {
    this.repeat = repeat;
    this.applyLoop();
    this.emit('state');
  }

  // ---- When something goes wrong ----
  async fail(error) {
    const run = this.run;
    this.failures += 1;
    const dark = error.dark || this.failures >= this.films.length;
    this.dark = dark;
    this.emit(dark ? 'dark' : 'skip', { error });
    if (dark && !this.unattended) {
      this.wanted = false;
      this.failures = 0;
      this.emit('state');
      return;
    }
    await wait(dark ? 10000 : 2200);
    if (run !== this.run) return;
    if (dark) this.drop();
    return this.show(dark ? this.index : this.index + 1);
  }
  // A film that stopped moving on although nobody paused it: a lost connection, a sleeping TV.
  watch() {
    if (!this.wanted || !this.lit || document.hidden) return;
    const still = performance.now() - this.progress;
    if (still > 24000) {
      this.drop();
      this.show(this.index, { at: this.time });
    } else if (still > 8000) this.player.play().catch(() => {});
  }
}
