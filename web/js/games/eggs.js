// Egg Hatch: tap eggs until they crack open and a dino pops out and roars.
// Pure cause and effect for the toddler: easy hatches in one tap, hard
// takes three (with cracks showing progress) and has twice as many eggs.

import { DINOS, DINO_IDS, dinoSVG, eggSVG, shellSVG, EGG_COLOURS } from '../art.js';
import { el, sample, replay, speak, confetti } from '../ui.js';
import * as sound from '../sound.js';

export function eggs({ root, level, later, onWin }) {
  const easy = level === 'easy';
  const tapsNeeded = easy ? 1 : 3;
  const ids = sample(DINO_IDS, easy ? 3 : 6);
  let hatched = 0;

  root.classList.add(easy ? 'few' : 'many');
  later(() => speak(easy ? 'Tap an egg!' : 'Tap, tap, tap the eggs!'), 400);

  ids.forEach((id, i) => {
    const colour = EGG_COLOURS[i % EGG_COLOURS.length];
    const dino = DINOS[id];
    let taps = 0;
    let open = false;
    const slot = el('button', { class: 'egg-slot', 'aria-label': 'Egg', html: eggSVG(0, colour) });

    slot.addEventListener('click', () => {
      if (open) {
        // Already hatched: tapping again is still rewarding.
        replay(slot.querySelector('.hatch'), 'bounce');
        sound.roar(dino.size, dino.meow);
        later(() => speak(dino.name), 700);
        return;
      }
      taps++;
      sound.crack();
      if (taps < tapsNeeded) {
        slot.innerHTML = eggSVG(taps, colour);
        replay(slot, 'wobble');
        return;
      }
      open = true;
      hatched++;
      slot.classList.add('hatched');
      slot.setAttribute('aria-label', dino.name);
      slot.innerHTML = `<div class="hatch">${dinoSVG(id)}</div><div class="shell">${shellSVG(colour)}</div>`;
      later(() => sound.roar(dino.size, dino.meow), 200);
      later(() => speak(dino.name), 1000);
      if (hatched === ids.length) {
        later(() => {
          confetti();
          onWin(ids);
        }, 2000);
      }
    });
    root.append(slot);
  });
}
