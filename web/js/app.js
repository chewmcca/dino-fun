// Screens: pick a player -> menu (games, level, sticker book) -> game -> sticker prize.

import { DINOS, DINO_IDS, dinoSVG, eggSVG, leafSVG, meatSVG, footprintSVG, bushSVG } from './art.js';
import { el, art, pick, replay, speak, confetti } from './ui.js';
import * as sound from './sound.js';
import * as music from './music.js';
import { eggs } from './games/eggs.js';
import { feed } from './games/feed.js';
import { find } from './games/find.js';
import { match } from './games/match.js';
import { colour } from './games/colour.js';
import { mystery } from './games/mystery.js';
import { FACTS } from './facts.js';

const GAMES = {
  eggs: { title: 'Egg Hatch', say: 'Egg hatch!', start: eggs, icon: () => art(eggSVG(1)) },
  feed: {
    title: 'Feed the Dino',
    say: 'Feed the dino!',
    start: feed,
    icon: () => el('div', { class: 'art icon-pair' }, [art(leafSVG()), art(meatSVG())]),
  },
  find: { title: 'Find the Dino', say: 'Find the dino!', start: find, icon: () => art(dinoSVG('triceratops')) },
  match: {
    title: 'Dino Match',
    say: 'Dino match!',
    start: match,
    icon: () => el('div', { class: 'art icon-pair' }, [art(footprintSVG(), 'mini-card'), art(dinoSVG('stego'), 'mini-card front')]),
  },
  colour: {
    title: 'Colouring',
    say: 'Colouring!',
    start: colour,
    icon: () => el('div', { class: 'art emoji-art' }, '🎨'),
  },
  mystery: {
    title: 'Mystery Dino',
    say: 'Mystery dino!',
    start: mystery,
    icon: () => art(bushSVG()),
  },
};

/** Each player is shown as a dinosaur in their colour: no reading needed. */
const AVATAR = { green: 'stego', orange: 'trex' };

const app = document.getElementById('app');
const state = { profiles: [], current: null };
let cleanup = null;

// Audio may only start after a user gesture; unlock it (and start the
// background music) on the very first tap.
document.addEventListener(
  'pointerdown',
  () => {
    sound.unlock();
    music.start();
  },
  { once: true },
);

// ---- API (the game still works if the server can't save, just without persistence) ----

async function api(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${url}: ${res.status}`);
  return res.json();
}

async function loadProfiles() {
  try {
    state.profiles = await api('GET', '/api/profiles');
  } catch (e) {
    console.warn('Could not load profiles, playing without saving', e);
    state.profiles = [
      { id: 'green', level: 'easy', stickers: {} },
      { id: 'orange', level: 'hard', stickers: {} },
    ];
  }
}

const stickerTotal = (p) => Object.values(p.stickers).reduce((a, b) => a + b, 0);

// ---- Screen plumbing ----

function screen(cls, children) {
  cleanup?.();
  cleanup = null;
  app.replaceChildren(el('div', { class: `screen ${cls}` }, children));
}

const roundButton = (label, content, onclick) =>
  el('button', { class: 'round-btn', 'aria-label': label, onclick }, content);

/** Music on/off. Only on the picker and menu, away from little fingers mid-game. */
function musicButton(extraClass = '') {
  const label = () => (music.isOn() ? 'Music off' : 'Music on');
  const btn = roundButton(label(), music.isOn() ? '🎵' : '🔇', () => {
    const on = music.toggle();
    btn.textContent = on ? '🎵' : '🔇';
    btn.setAttribute('aria-label', label());
    btn.classList.toggle('muted', !on);
  });
  btn.classList.add('music-btn');
  if (extraClass) btn.classList.add(extraClass);
  btn.classList.toggle('muted', !music.isOn());
  return btn;
}

const homeButton = () =>
  roundButton('Home', '🏠', () => {
    sound.pop();
    showMenu();
  });

// ---- Pick a player ----

function showProfiles() {
  const buttons = state.profiles.map((p) =>
    el(
      'button',
      {
        class: `avatar-btn ${p.id}`,
        'aria-label': `${p.id} player`,
        onclick: () => {
          sound.pop();
          state.current = p;
          speak(`Hello ${DINOS[AVATAR[p.id]].name}!`);
          showMenu();
        },
      },
      [art(dinoSVG(AVATAR[p.id])), el('span', { class: 'badge' }, `⭐ ${stickerTotal(p)}`)],
    ),
  );
  screen('profiles', [
    musicButton('corner'),
    el('h1', { class: 'title' }, 'Dino Fun'),
    el('div', { class: 'avatar-row' }, buttons),
  ]);
}

// ---- Menu ----

function showMenu() {
  const p = state.current;

  const levelButton = (level, svg, label, saying) =>
    el(
      'button',
      {
        class: `level-btn ${p.level === level ? 'on' : ''}`,
        'aria-label': label,
        'aria-pressed': String(p.level === level),
        onclick: () => setLevel(level, saying),
      },
      art(svg),
    );

  const tiles = Object.entries(GAMES).map(([key, g]) =>
    el(
      'button',
      {
        class: `tile tile-${key}`,
        onclick: () => {
          sound.pop();
          speak(g.say);
          showGame(key);
        },
      },
      [g.icon(), el('span', { class: 'tile-label' }, g.title)],
    ),
  );
  tiles.push(
    el(
      'button',
      {
        class: 'tile tile-stickers',
        onclick: () => {
          sound.pop();
          speak('Sticker book!');
          showStickers();
        },
      },
      [el('div', { class: 'art emoji-art' }, '⭐'), el('span', { class: 'tile-label' }, `Stickers · ${stickerTotal(p)}`)],
    ),
  );

  screen('menu', [
    el('div', { class: 'topbar' }, [
      roundButton('Change player', art(dinoSVG(AVATAR[p.id])), () => {
        sound.pop();
        showProfiles();
      }),
      el('div', { class: 'level-toggle', role: 'group', 'aria-label': 'Difficulty' }, [
        levelButton('easy', eggSVG(0), 'Little dino (easy)', 'Little dino!'),
        levelButton('hard', dinoSVG('trex'), 'Big dino (harder)', 'Big dino!'),
      ]),
      musicButton(),
    ]),
    el('div', { class: 'tiles' }, tiles),
  ]);
}

async function setLevel(level, saying) {
  const p = state.current;
  sound.pop();
  speak(saying);
  if (p.level === level) return;
  p.level = level;
  showMenu();
  try {
    Object.assign(p, await api('PUT', `/api/profiles/${p.id}/level`, { level }));
  } catch (e) {
    console.warn('Could not save level', e);
  }
}

// ---- A game ----

function showGame(key) {
  const g = GAMES[key];
  const board = el('div', { class: `board board-${key}` });
  screen(`game game-${key}`, [el('div', { class: 'topbar' }, [homeButton()]), board]);

  // Games schedule everything through `later`, so leaving mid-animation
  // cancels all their pending timers in one go.
  const timers = new Set();
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };
  const stop = g.start({
    root: board,
    level: state.current.level,
    later,
    onWin: (candidates) => later(() => win(key, candidates), 900),
  });
  cleanup = () => {
    timers.forEach(clearTimeout);
    stop?.();
  };
}

/** Award a sticker, preferring one this child doesn't have yet. */
/** "You got a T-Rex sticker! Did you know? T-Rex had teeth as big as bananas!" */
function stickerAnnouncement(id) {
  const name = DINOS[id].name;
  const got = `You got ${/^[AEIOU]/i.test(name) ? 'an' : 'a'} ${name} sticker!`;
  const facts = FACTS[id];
  return facts?.length ? `${got} Did you know? ${pick(facts)}` : got;
}

async function win(key, candidates = DINO_IDS) {
  const p = state.current;
  const unseen = candidates.filter((id) => !p.stickers[id]);
  const dino = pick(unseen.length ? unseen : candidates);
  p.stickers[dino] = (p.stickers[dino] || 0) + 1; // show it straight away; server confirms below

  sound.yay();
  confetti(60);
  setTimeout(() => speak(stickerAnnouncement(dino)), 500);

  const close = (then) => () => {
    sound.pop();
    then();
  };
  app.append(
    el('div', { class: 'overlay' }, [
      el('div', { class: 'prize' }, [
        el('div', { class: 'stars' }, '⭐ ⭐ ⭐'),
        art(dinoSVG(dino), 'prize-art'),
        el('div', { class: 'prize-actions' }, [
          el('button', { class: 'big-btn', 'aria-label': 'Play again', onclick: close(() => showGame(key)) }, '🔁'),
          el('button', { class: 'big-btn', 'aria-label': 'Sticker book', onclick: close(showStickers) }, '📖'),
          el('button', { class: 'big-btn', 'aria-label': 'Home', onclick: close(showMenu) }, '🏠'),
        ]),
      ]),
    ]),
  );

  try {
    Object.assign(p, await api('POST', `/api/profiles/${p.id}/stickers`, { dino }));
  } catch (e) {
    console.warn('Could not save sticker', e);
  }
}

// ---- Sticker book ----

function showStickers() {
  const p = state.current;
  const stickers = DINO_IDS.map((id) => {
    const count = p.stickers[id] || 0;
    const btn = el(
      'button',
      { class: `sticker ${count ? 'got' : 'missing'}`, 'aria-label': count ? DINOS[id].name : 'Not found yet' },
      [art(dinoSVG(id)), count > 1 ? el('span', { class: 'count' }, `×${count}`) : null],
    );
    btn.addEventListener('click', () => {
      if (count) {
        replay(btn, 'bounce');
        sound.roar(DINOS[id].size, DINOS[id].meow);
        setTimeout(() => speak(DINOS[id].name), 700);
      } else {
        replay(btn, 'wobble');
        speak('Play a game to find this dinosaur!');
      }
    });
    return btn;
  });
  const found = DINO_IDS.filter((id) => p.stickers[id]).length;
  screen('stickers', [
    el('div', { class: 'topbar' }, [
      homeButton(),
      el('div', { class: 'sticker-progress' }, `⭐ ${found} / ${DINO_IDS.length}`),
    ]),
    el('div', { class: 'sticker-grid' }, stickers),
  ]);
}

await loadProfiles();
showProfiles();
