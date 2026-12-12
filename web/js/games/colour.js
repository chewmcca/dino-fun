// Colouring: pick a dino, then tap a colour and tap a part of the dino to
// fill it in. No right or wrong, so both levels play the same. The ✔ button
// celebrates the picture and awards that dino's sticker.
//
// Rather than drawing separate colouring-book art, this reuses each dino's
// normal SVG and converts it on the fly: every shape becomes a white region
// with a dark outline, except the face details tagged class="fx" in art.js.

import { DINOS, DINO_IDS, dinoSVG } from '../art.js';
import { el, art, replay, speak, confetti } from '../ui.js';
import * as sound from '../sound.js';

const PALETTE = [
  ['Red', '#e53935'],
  ['Orange', '#fb8c00'],
  ['Yellow', '#fdd835'],
  ['Green', '#43a047'],
  ['Blue', '#1e88e5'],
  ['Purple', '#8e24aa'],
  ['Pink', '#f06292'],
  ['Brown', '#8d6e63'],
  ['Black', '#37383d'],
  ['White', '#ffffff'], // doubles as the eraser
];
const WHITE = '#ffffff';
const MIN_COLOURED = 3; // parts coloured before ✔ counts as finished

export function colour({ root, later, onWin }) {
  showPicker();

  function showPicker() {
    root.classList.remove('colouring');
    const grid = el('div', { class: 'sticker-grid' });
    for (const id of DINO_IDS) {
      const btn = el('button', { class: 'sticker', 'aria-label': DINOS[id].name }, art(dinoSVG(id)));
      btn.addEventListener('click', () => {
        sound.pop();
        startColouring(id);
      });
      grid.append(btn);
    }
    root.replaceChildren(grid);
    later(() => speak('Pick a dinosaur to colour!'), 400);
  }

  function startColouring(id) {
    const dino = DINOS[id];
    let current = PALETTE[0][1];
    let finished = false;

    root.classList.add('colouring');
    const picture = el('div', { class: 'colour-dino', html: dinoSVG(id) });
    const regions = toColouringPage(picture.querySelector('svg'), dino.line);

    picture.addEventListener('click', (e) => {
      const region = e.target.closest('[data-region]');
      if (!region || finished) return;
      region.setAttribute(region.dataset.region, current); // 'fill' or 'stroke'
      sound.pop();
    });

    const swatches = PALETTE.map(([name, hex], i) => {
      const s = el('button', {
        class: `swatch ${i === 0 ? 'on' : ''} ${hex === WHITE ? 'white' : ''}`,
        'aria-label': name,
        'aria-pressed': String(i === 0),
      });
      s.style.background = hex;
      s.addEventListener('click', () => {
        current = hex;
        for (const other of swatches) {
          other.classList.toggle('on', other === s);
          other.setAttribute('aria-pressed', String(other === s));
        }
        speak(name);
      });
      return s;
    });

    const done = el('button', { class: 'done-btn', 'aria-label': 'Finished' }, '✔');
    done.addEventListener('click', () => {
      if (finished) return;
      const coloured = regions.filter((r) => r.getAttribute(r.dataset.region) !== WHITE).length;
      if (coloured < MIN_COLOURED) {
        replay(done, 'wobble');
        speak('Colour some more!');
        return;
      }
      finished = true;
      replay(picture, 'bounce');
      sound.roar(dino.size, dino.meow);
      later(() => speak(`What a beautiful ${dino.name}!`), 900);
      later(() => {
        confetti();
        onWin([id]);
      }, 2200);
    });

    root.replaceChildren(
      el('div', { class: 'colour-stage' }, picture),
      el('div', { class: 'palette' }, [...swatches, done]),
    );
    later(() => speak(`Let's colour the ${dino.name}!`), 300);
  }
}

/**
 * Turn a dino SVG into a colouring page in place and return its regions.
 *
 * - A filled shape becomes a white region coloured through `fill`, and gets
 *   an outline if it had none (bellies, spots).
 * - A thick stroke in a body colour (a Brontosaurus neck, a cat tail) becomes
 *   a white region coloured through `stroke`.
 * - Any other stroke (arms, stripes, sail lines) becomes an outline.
 */
function toColouringPage(svg, line) {
  const regions = [];
  for (const node of svg.querySelectorAll('g *')) {
    if (node.closest('.fx')) continue;
    const fill = node.getAttribute('fill');
    const stroke = node.getAttribute('stroke');
    const width = parseFloat(node.getAttribute('stroke-width') || '0');
    if (fill && fill !== 'none') {
      node.setAttribute('fill', WHITE);
      if (!stroke || stroke === 'none') {
        node.setAttribute('stroke', line);
        node.setAttribute('stroke-width', '2.5');
      }
      node.removeAttribute('opacity');
      node.dataset.region = 'fill';
      regions.push(node);
    } else if (stroke && stroke !== 'none') {
      if (width >= 8 && stroke !== line) {
        node.setAttribute('stroke', WHITE);
        node.dataset.region = 'stroke';
        regions.push(node);
      } else {
        node.setAttribute('stroke', line);
      }
    }
  }
  return regions;
}
