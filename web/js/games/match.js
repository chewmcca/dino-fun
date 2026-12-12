// Dino Match: classic memory pairs. Easy has 3 pairs, hard has 6.
// A mismatch just flips back quietly: no buzzer, nothing to "lose".

import { DINOS, DINO_IDS, dinoSVG, footprintSVG } from '../art.js';
import { el, sample, shuffle, replay, speak, confetti } from '../ui.js';
import * as sound from '../sound.js';

export function match({ root, level, later, onWin }) {
  const easy = level === 'easy';
  const pairs = easy ? 3 : 6;
  const ids = sample(DINO_IDS, pairs);
  let open = [];
  let matched = 0;
  let locked = false;

  const grid = el('div', { class: `cards ${easy ? 'c3' : 'c4'}` });
  root.append(grid);

  for (const id of shuffle([...ids, ...ids])) {
    const card = el('button', { class: 'card', 'aria-label': 'Card' }, [
      el('div', { class: 'card-inner' }, [
        el('div', { class: 'face back', html: footprintSVG() }),
        el('div', { class: 'face front', html: dinoSVG(id) }),
      ]),
    ]);
    card.addEventListener('click', () => flip(card, id));
    grid.append(card);
  }

  later(() => speak('Find two the same!'), 400);

  function flip(card, id) {
    if (locked || card.classList.contains('up')) return;
    card.classList.add('up');
    card.setAttribute('aria-label', DINOS[id].name);
    sound.pop();
    open.push({ card, id });
    if (open.length < 2) return;

    locked = true;
    const [a, b] = open;
    open = [];
    if (a.id === b.id) {
      later(() => {
        for (const c of [a.card, b.card]) {
          c.classList.add('matched');
          replay(c, 'bounce');
        }
        sound.chime();
        speak(DINOS[id].name);
        matched++;
        locked = false;
        if (matched === pairs) {
          later(() => {
            confetti();
            onWin(ids);
          }, 1300);
        }
      }, 450);
    } else {
      later(() => {
        for (const c of [a.card, b.card]) {
          c.classList.remove('up');
          c.setAttribute('aria-label', 'Card');
        }
        locked = false;
      }, 1100);
    }
  }
}
