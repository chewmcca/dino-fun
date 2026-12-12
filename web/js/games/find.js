// Find the Dino: a voice asks for a dinosaur by name; tap the right one.
// Easy: 2 choices, and after a wrong tap the right one glows. Hard: 4
// choices and the name is also written, for a 5-year-old starting to read.

import { DINOS, DINO_IDS, dinoSVG } from '../art.js';
import { el, pick, sample, shuffle, replay, speak, confetti } from '../ui.js';
import * as sound from '../sound.js';

const ROUNDS = 5;

export function find({ root, level, later, onWin }) {
  const easy = level === 'easy';
  const choiceCount = easy ? 2 : 4;
  let round = 0;
  let target = null;
  let locked = false;
  const found = [];

  const nameText = el('span', { class: 'prompt-name' });
  const prompt = el('button', { class: 'prompt-btn', 'aria-label': 'Say it again', onclick: () => ask() }, [
    el('span', { 'aria-hidden': 'true' }, '🔊'),
    nameText,
  ]);
  const pips = Array.from({ length: ROUNDS }, () => el('span', { class: 'pip' }));
  const choices = el('div', { class: `choices n${choiceCount}` });
  root.append(el('div', { class: 'find-top' }, [prompt, el('div', { class: 'meter' }, pips)]), choices);

  const ask = () => speak(`Find the ${DINOS[target].name}!`);

  function nextRound() {
    if (round === ROUNDS) {
      confetti();
      onWin(found);
      return;
    }
    target = pick(DINO_IDS.filter((d) => d !== target));
    const others = sample(DINO_IDS.filter((d) => d !== target), choiceCount - 1);
    choices.replaceChildren(...shuffle([target, ...others]).map(card));
    nameText.textContent = easy ? '' : DINOS[target].name;
    locked = false;
    later(ask, 350);
  }

  function card(id) {
    const btn = el('button', { class: 'choice pop-in', html: dinoSVG(id), dataset: { id } });
    btn.addEventListener('click', () => choose(btn, id));
    return btn;
  }

  function choose(btn, id) {
    if (locked) return;
    if (id === target) {
      locked = true;
      btn.classList.add('right');
      replay(btn, 'bounce');
      sound.chime();
      confetti(24);
      speak(`Yes! You found the ${DINOS[id].name}!`);
      pips[round].classList.add('full');
      found.push(id);
      round++;
      later(nextRound, 2200);
    } else {
      replay(btn, 'shake');
      sound.boop();
      speak(`That's the ${DINOS[id].name}. Find the ${DINOS[target].name}!`);
      if (easy) choices.querySelector(`[data-id="${target}"]`)?.classList.add('hint');
    }
  }

  nextRound();
}
