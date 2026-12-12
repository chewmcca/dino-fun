// Feed the Dino: drag (or just tap) food to a hungry dinosaur.
// Easy: any food is yummy. Hard: plant-eaters want leaves, meat-eaters want
// meat, and the wrong one gets a head shake and a spoken hint.

import { DINOS, DINO_IDS, dinoSVG, FOOD_SVG } from '../art.js';
import { el, pick, shuffle, replay, speak, confetti } from '../ui.js';
import * as sound from '../sound.js';

const FOODS = ['plants', 'meat'];
const YUMS = ['Yum!', 'Crunch!', 'More please!', 'Yummy!'];

export function feed({ root, level, later, onWin }) {
  const easy = level === 'easy';
  const id = pick(DINO_IDS);
  const dino = DINOS[id];
  const goal = easy ? 3 : 5;
  const traySize = easy ? 3 : 4;
  let fed = 0;
  let busy = false; // a piece of food is mid-flight
  let done = false;

  const pips = Array.from({ length: goal }, () => el('span', { class: 'pip' }));
  const dinoBox = el('div', { class: 'feed-dino', html: dinoSVG(id) });
  const tray = el('div', { class: 'tray' });
  root.append(el('div', { class: 'meter' }, pips), el('div', { class: 'feed-stage' }, dinoBox), tray);

  // Hard mode always offers at least two of the right food so it's never a
  // dead end; easy mode is just a random mix.
  const initial = easy
    ? Array.from({ length: traySize }, () => pick(FOODS))
    : shuffle([dino.diet, dino.diet, pick(FOODS), pick(FOODS)]);
  initial.forEach((type) => tray.append(foodItem(type)));

  later(() => speak(easy ? `Feed the ${dino.name}!` : `${dino.name} is hungry! Plants or meat?`), 400);

  function foodItem(type) {
    const item = el('button', { class: 'food pop-in', 'aria-label': type === 'meat' ? 'Meat' : 'Leaf', html: FOOD_SVG[type](), dataset: { type } });
    makeDraggable(item);
    return item;
  }

  /** Replace an eaten item, keeping at least one right answer on the tray. */
  function refill(oldItem) {
    const others = [...tray.children].filter((c) => c !== oldItem);
    const hasRight = others.some((c) => c.dataset.type === dino.diet);
    oldItem.replaceWith(foodItem(easy || hasRight ? pick(FOODS) : dino.diet));
  }

  function makeDraggable(item) {
    item.addEventListener('pointerdown', (e) => {
      if (busy || done) return;
      e.preventDefault();
      item.setPointerCapture(e.pointerId);
      const sx = e.clientX;
      const sy = e.clientY;
      let moved = false;
      item.classList.add('dragging');
      item.style.transition = 'none'; // follow the finger exactly (inline beats the stylesheet)

      const move = (ev) => {
        const dx = ev.clientX - sx;
        const dy = ev.clientY - sy;
        if (Math.hypot(dx, dy) > 12) moved = true;
        item.style.transform = `translate(${dx}px, ${dy}px) scale(1.15)`;
      };
      const up = (ev) => {
        item.removeEventListener('pointermove', move);
        item.removeEventListener('pointerup', up);
        item.removeEventListener('pointercancel', up);
        item.classList.remove('dragging');
        // A plain tap counts too: little fingers find dragging hard.
        if (ev.type !== 'pointercancel' && (!moved || overDino(ev.clientX, ev.clientY))) flyToMouth(item);
        else snapBack(item);
      };
      item.addEventListener('pointermove', move);
      item.addEventListener('pointerup', up);
      item.addEventListener('pointercancel', up);
    });
  }

  function overDino(x, y) {
    const r = dinoBox.getBoundingClientRect();
    const pad = 40;
    return x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad;
  }

  /** Where the item sits with no transform, so we can aim from there. */
  function restingCentre(item) {
    const current = item.style.transform;
    item.style.transition = 'none';
    item.style.transform = 'none';
    const r = item.getBoundingClientRect();
    item.style.transform = current;
    void item.offsetWidth;
    return [r.left + r.width / 2, r.top + r.height / 2];
  }

  function flyToMouth(item) {
    busy = true;
    const [cx, cy] = restingCentre(item);
    const d = dinoBox.getBoundingClientRect();
    // Dinos face right, mouths roughly at 80% across and 40% down.
    const tx = d.left + d.width * 0.8 - cx;
    const ty = d.top + d.height * 0.4 - cy;
    item.style.transition = 'transform .45s ease-in';
    item.style.transform = `translate(${tx}px, ${ty}px) scale(.5)`;
    later(() => eat(item), 450);
  }

  function snapBack(item) {
    item.style.transition = 'transform .3s ease-out';
    item.style.transform = '';
  }

  function eat(item) {
    const ok = easy || item.dataset.type === dino.diet;
    if (!ok) {
      sound.boop();
      replay(dinoBox, 'shake');
      speak(`No thank you! ${dino.name} eats ${dino.diet === 'meat' ? 'meat' : 'plants'}!`);
      snapBack(item);
      busy = false;
      return;
    }
    item.classList.add('eaten');
    sound.nom();
    replay(dinoBox, 'chomp');
    pips[fed].classList.add('full');
    fed++;
    if (fed === goal) {
      done = true;
      later(() => sound.roar(dino.size, dino.meow), 400);
      later(() => speak("Yum! I'm full! Thank you!"), 1300);
      later(() => {
        confetti();
        onWin([id]);
      }, 1600);
      return;
    }
    if (Math.random() < 0.6) speak(pick(YUMS));
    later(() => {
      refill(item);
      busy = false;
    }, 450);
  }
}
