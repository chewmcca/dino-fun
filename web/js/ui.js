// Small DOM and randomness helpers shared by every screen.

import { setDucked } from './music.js';

/** el('button', {class: 'x', onclick: fn, html: '<svg…>'}, [child, 'text']) */
export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === 'html') node.innerHTML = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of [].concat(children)) {
    if (child != null) node.append(child);
  }
  return node;
}

/** A box that scales an SVG string to fill it. */
export const art = (svg, cls = '') => el('div', { class: `art ${cls}`, html: svg });

export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const sample = (arr, n) => shuffle(arr).slice(0, n);

/** Restart a one-shot CSS animation class (bounce, shake…) even if it's already on. */
export function replay(node, cls) {
  node.classList.remove(cls);
  void node.offsetWidth; // force a reflow so the browser sees the class as new
  node.classList.add(cls);
  node.addEventListener('animationend', () => node.classList.remove(cls), { once: true });
}

// ---- Speech: the kids can't read, so every instruction is spoken. ----

let voice = null;
function chooseVoice() {
  const voices = speechSynthesis.getVoices();
  voice =
    voices.find((v) => v.lang === navigator.language) ||
    voices.find((v) => v.lang.startsWith('en')) ||
    null;
}
if ('speechSynthesis' in window) {
  chooseVoice();
  speechSynthesis.addEventListener?.('voiceschanged', chooseVoice);
}

export function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel(); // newest prompt wins; don't queue up a backlog
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.rate = 0.9;
  u.pitch = 1.15;
  // Dip the background music so the words are easy to hear.
  u.onstart = () => setDucked(true);
  u.onend = u.onerror = () => setDucked(false);
  speechSynthesis.speak(u);
}

// ---- Confetti ----

const COLOURS = ['#ff7a3d', '#ffca28', '#66bb6a', '#42a5f5', '#ab47bc', '#ef5350'];

export function confetti(count = 40) {
  const fx = document.getElementById('fx');
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 150 + Math.random() * 350;
    const bit = el('span', { class: 'confetti' });
    bit.style.background = pick(COLOURS);
    bit.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    bit.style.setProperty('--dy', `${Math.sin(angle) * dist + 200}px`); // drift downwards
    bit.style.setProperty('--r', `${Math.random() * 720 - 360}deg`);
    bit.style.animationDelay = `${Math.random() * 0.15}s`;
    fx.append(bit);
    bit.addEventListener('animationend', () => bit.remove(), { once: true });
  }
}
