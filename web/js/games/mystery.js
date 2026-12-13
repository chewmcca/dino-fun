// Mystery Dino: a dino hides in a bush; tap picture clues to work out which
// of the cards it is, then tap that card.
//
// Easy: 3 cards with colour, peek and roar clues. The colour clue fades the
// cards that don't match.
// Hard: 6 cards with roar, food, stroke and footprint clues. Each clue adds
// a chip to every card (its own answer) so a child can compare, and the ✖ on
// a card turns it over to rule it out. The cards are chosen so that the four
// clues together always single out the hidden dino. 🧠 turns over one wrong
// card as a hint.

import { DINOS, DINO_IDS, dinoSVG, bushSVG, splashSVG, footprintSVG, leafSVG, meatSVG } from '../art.js';
import { TRAITS, roarClass } from '../traits.js';
import { el, pick, sample, shuffle, replay, speak, confetti } from '../ui.js';
import * as sound from '../sound.js';

/** The answer each hard clue gives for a dino, as a picture chip. */
const CHIP = {
  roar: (id) => ({ small: '🔈', medium: '🔉', big: '🔊', meow: '🐱' })[roarClass(DINOS[id])],
  food: (id) => (DINOS[id].diet === 'meat' ? '🍖' : '🍃'),
  stroke: (id) => (TRAITS[id].likesStroke ? '😊' : '😠'),
  legs: (id) => ({ 2: '🦶2', 4: '🦶4', fly: '🪽' })[TRAITS[id].legs],
};
const HARD_CLUES = Object.keys(CHIP);

const ROAR_WORDS = {
  small: 'A little roar!',
  medium: 'A middle-sized roar!',
  big: 'A great big roar!',
  meow: "A meow-roar! It's a cat-dino!",
};

/** Two easy-mode distractors whose colours are clearly different from the target's and each other's. */
function easyDistractors(ids, target) {
  const picked = [];
  const colours = new Set([TRAITS[target].colour]);
  for (const id of shuffle(ids)) {
    if (id === target || colours.has(TRAITS[id].colour)) continue;
    picked.push(id);
    colours.add(TRAITS[id].colour);
    if (picked.length === 2) break;
  }
  return picked;
}

/** Five hard-mode distractors, each differing from the target in at least one clue. */
function hardDistractors(ids, target) {
  const signature = (id) => HARD_CLUES.map((c) => CHIP[c](id)).join('|');
  const mine = signature(target);
  return sample(
    ids.filter((id) => id !== target && signature(id) !== mine),
    5,
  );
}

export function mystery({ root, level, later, onWin }) {
  const easy = level === 'easy';
  const ids = DINO_IDS.filter((id) => TRAITS[id]);
  const target = pick(ids);
  const dino = DINOS[target];
  const candidates = shuffle([target, ...(easy ? easyDistractors(ids, target) : hardDistractors(ids, target))]);
  let solved = false;

  const bush = el('div', { class: 'bush', html: bushSVG() });
  const answers = el('div', { class: 'mystery-answers' });
  const clueBar = el('div', { class: 'clue-bar' });
  const grid = el('div', { class: `mystery-cards ${easy ? 'few' : 'many'}` });
  root.append(el('div', { class: 'mystery-top' }, [bush, answers]), clueBar, grid);

  // ---- Cards ----

  const cards = new Map();
  for (const id of candidates) {
    const pickBtn = el('button', { class: 'm-pick', 'aria-label': `Is it the ${DINOS[id].name}?`, html: dinoSVG(id) });
    const chips = el('div', { class: 'chips' });
    const card = el('div', { class: 'm-card pop-in', dataset: { id } }, [pickBtn, chips]);
    pickBtn.addEventListener('click', () => guess(id));
    if (!easy) {
      const cross = el('button', { class: 'm-cross', 'aria-label': `Not the ${DINOS[id].name}` }, '✖');
      cross.addEventListener('click', () => {
        sound.pop();
        const out = card.classList.toggle('out');
        cross.textContent = out ? '↩' : '✖';
        cross.setAttribute('aria-label', out ? `Bring back the ${DINOS[id].name}` : `Not the ${DINOS[id].name}`);
      });
      card.append(cross);
    }
    cards.set(id, { card, chips });
    grid.append(card);
  }

  function turnOver(id) {
    const { card } = cards.get(id);
    card.classList.add('out');
    const cross = card.querySelector('.m-cross');
    if (cross) cross.textContent = '↩';
  }

  function guess(id) {
    if (solved) return;
    const { card } = cards.get(id);
    if (id !== target) {
      replay(card, 'shake');
      sound.boop();
      speak(`Not the ${DINOS[id].name}! Keep looking.`);
      if (easy) card.classList.add('faded');
      else turnOver(id);
      return;
    }
    solved = true;
    card.classList.add('right');
    bush.classList.add('revealed');
    bush.innerHTML = dinoSVG(target);
    sound.roar(dino.size, dino.meow);
    later(() => speak(`It was the ${dino.name}!`), 1100);
    later(() => {
      confetti();
      onWin([target]);
    }, 2600);
  }

  // ---- Clue effects ----

  function showAnswer(node) {
    node.classList.add('pop-in');
    answers.append(node);
  }

  const chip = (text) => el('span', { class: 'answer-chip' }, text);

  /** Float an emoji up out of the bush. */
  function puff(text) {
    const p = el('span', { class: 'puff' }, text);
    bush.append(p);
    p.addEventListener('animationend', () => p.remove(), { once: true });
  }

  function addChips(clue) {
    for (const [id, { chips }] of cards) {
      if (!chips.querySelector(`[data-clue="${clue}"]`)) {
        chips.append(el('span', { class: 'chip', dataset: { clue } }, CHIP[clue](id)));
      }
    }
  }

  const once = new Set();
  const firstTime = (key) => !once.has(key) && once.add(key);

  const CLUES = {
    colour: {
      icon: '🎨',
      label: 'Colour',
      run() {
        if (firstTime('colour')) showAnswer(el('div', { class: 'splash', html: splashSVG(dino.body) }));
        speak(`It's ${TRAITS[target].colour}!`);
        for (const [id, { card }] of cards) if (DINOS[id].body !== dino.body) card.classList.add('faded');
      },
    },
    peek: {
      icon: '🔍',
      label: 'Peek',
      run() {
        if (firstTime('peek')) {
          const view = el('div', { class: 'peek', html: dinoSVG(target) });
          const [x, y] = TRAITS[target].peek;
          view.querySelector('svg').setAttribute('viewBox', `${x - 34} ${y - 34} 68 68`);
          showAnswer(view);
        }
        speak('Peek! What can you see?');
      },
    },
    roar: {
      icon: '🔊',
      label: 'Roar',
      run() {
        replay(bush, 'wobble');
        sound.roar(dino.size, dino.meow);
        if (!easy) {
          if (firstTime('roar')) showAnswer(chip(CHIP.roar(target)));
          addChips('roar');
        }
        later(() => speak(ROAR_WORDS[roarClass(dino)]), 1200);
      },
    },
    food: {
      icon: '🍽️',
      label: 'Food',
      run() {
        const eats = dino.diet;
        const plate = el('div', { class: 'plate' }, [
          el('div', { class: `bite ${eats === 'plants' ? 'eaten' : 'left'}`, html: leafSVG() }),
          el('div', { class: `bite ${eats === 'meat' ? 'eaten' : 'left'}`, html: meatSVG() }),
        ]);
        bush.append(plate);
        later(() => {
          sound.nom();
          replay(bush, 'chomp');
        }, 600);
        later(() => plate.remove(), 1500);
        later(() => {
          if (firstTime('food')) showAnswer(chip(CHIP.food(target)));
          addChips('food');
          speak(eats === 'meat' ? 'Chomp! It eats meat!' : 'Munch! It eats plants!');
        }, 900);
      },
    },
    stroke: {
      icon: '✋',
      label: 'Stroke',
      run() {
        puff('✋');
        later(() => {
          if (TRAITS[target].likesStroke) {
            sound.purr();
            puff('💕');
            speak('It loves being stroked!');
          } else {
            sound.snort();
            replay(bush, 'shake');
            puff('💢');
            speak("Grr! It doesn't like being stroked!");
          }
          if (firstTime('stroke')) showAnswer(chip(CHIP.stroke(target)));
          addChips('stroke');
        }, 500);
      },
    },
    legs: {
      icon: '🦶',
      label: 'Footprints',
      run() {
        const legs = TRAITS[target].legs;
        if (legs === 'fly') {
          sound.flap();
          replay(bush, 'bounce');
          puff('🪽');
          later(() => speak('Flap flap! It can fly!'), 400);
        } else {
          const track = el('div', { class: 'track' });
          answers.append(track);
          for (let i = 0; i < legs; i++) {
            later(() => {
              sound.stomp();
              track.append(el('div', { class: 'print pop-in', html: footprintSVG('#5d4037') }));
            }, i * 380);
          }
          later(() => track.remove(), legs * 380 + 900);
          later(() => speak(legs === 2 ? 'Stomp, stomp! It walks on two legs!' : 'Stomp, stomp, stomp, stomp! It walks on four legs!'), legs * 380);
        }
        later(() => {
          if (firstTime('legs')) showAnswer(chip(CHIP.legs(target)));
          addChips('legs');
        }, (legs === 'fly' ? 1 : legs) * 380 + 200);
      },
    },
  };

  const clueKeys = easy ? ['colour', 'peek', 'roar'] : HARD_CLUES;
  for (const key of clueKeys) {
    const c = CLUES[key];
    const btn = el('button', { class: 'clue-btn', 'aria-label': c.label }, c.icon);
    btn.addEventListener('click', () => {
      if (solved) return;
      btn.classList.add('used');
      c.run();
    });
    clueBar.append(btn);
  }

  if (!easy) {
    const hint = el('button', { class: 'clue-btn hint', 'aria-label': 'Hint' }, '🧠');
    hint.addEventListener('click', () => {
      if (solved) return;
      const wrong = candidates.filter((id) => id !== target && !cards.get(id).card.classList.contains('out'));
      if (!wrong.length) return;
      const id = pick(wrong);
      turnOver(id);
      speak(`It's not the ${DINOS[id].name}!`);
    });
    clueBar.append(hint);
  }

  later(() => speak(easy ? "Who's hiding in the bush? Tap a clue!" : "Who's hiding in the bush? Use the clues to find out!"), 400);
}
