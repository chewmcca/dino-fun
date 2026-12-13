// Every sound is synthesised with the Web Audio API, so there are no audio
// files to ship or license. Browsers only allow audio after a user gesture,
// so app.js calls unlock() on the first tap.

let ctx = null;
let master = null;
let noiseBuffer = null;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
    // One second of white noise, reused for cracks, crunches and roar breath.
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export const unlock = audio;

/** Shared audio graph for music.js: context, master volume and noise buffer. */
export function output() {
  const a = audio();
  return a ? { ctx: a, master, noiseBuffer } : null;
}

/** Attack/decay envelope on a new gain node. */
function envelope(a, t, peak, dur) {
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + Math.min(0.03, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(master);
  return g;
}

function tone({ type = 'sine', from, to = from, dur, vol = 0.25, delay = 0 }) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  o.connect(envelope(a, t, vol, dur));
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise({ dur, vol = 0.3, freq = 1000, q = 1, delay = 0 }) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + delay;
  const src = a.createBufferSource();
  src.buffer = noiseBuffer;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  src.connect(f).connect(envelope(a, t, vol, dur));
  src.start(t);
  src.stop(t + dur + 0.05);
}

export const pop = () => tone({ from: 400, to: 900, dur: 0.12 });

export function crack() {
  noise({ dur: 0.08, vol: 0.45, freq: 2500, q: 1.5 });
  noise({ dur: 0.06, vol: 0.3, freq: 1700, q: 2, delay: 0.07 });
}

export function nom() {
  for (const d of [0, 0.17]) {
    tone({ type: 'square', from: 220, to: 120, dur: 0.1, vol: 0.1, delay: d });
    noise({ dur: 0.08, vol: 0.25, freq: 900, delay: d });
  }
}

const notes = (freqs, gap, dur, vol) =>
  freqs.forEach((f, i) => tone({ type: 'triangle', from: f, to: f * 1.01, dur, vol, delay: i * gap }));

export const chime = () => notes([523.25, 659.25, 783.99], 0.09, 0.35, 0.22);
export const yay = () => notes([523.25, 659.25, 783.99, 1046.5], 0.12, 0.45, 0.22);
export const boop = () => tone({ from: 330, to: 220, dur: 0.25, vol: 0.18 });

/**
 * A friendly cartoon roar: a sawtooth that swells then falls, with a fast
 * wobble and a breath of noise, through a low-pass filter so it rumbles
 * rather than screeches. `size` > 1 is deeper (big dinos), < 1 is squeakier.
 */
export function roar(size = 1, meowInstead = false) {
  if (meowInstead) return meow(size);
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  const base = 130 / size;
  const dur = 0.6 + 0.3 * size;

  const o = a.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(base * 1.5, t);
  o.frequency.linearRampToValueAtTime(base * 2.1, t + 0.15);
  o.frequency.exponentialRampToValueAtTime(base * 0.75, t + dur);

  const lfo = a.createOscillator();
  lfo.frequency.value = 26;
  const lfoDepth = a.createGain();
  lfoDepth.gain.value = base * 0.2;
  lfo.connect(lfoDepth).connect(o.frequency);

  const f = a.createBiquadFilter();
  f.type = 'lowpass';
  f.Q.value = 5;
  f.frequency.setValueAtTime(1100, t);
  f.frequency.linearRampToValueAtTime(450, t + dur);

  o.connect(f).connect(envelope(a, t, 0.35, dur));
  for (const n of [o, lfo]) {
    n.start(t);
    n.stop(t + dur + 0.05);
  }
  noise({ dur, vol: 0.12, freq: 500, q: 0.7 });
}

/**
 * A big "mee-OW" for the cat-dinos: pitch rises then falls while a band-pass
 * filter sweeps up and back down, which is roughly how the mouth shapes
 * "ee" to "ow". A soft growl underneath keeps it a little bit dinosaur.
 */
function meow(size = 1) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  const base = 480 / size;
  const dur = 0.75;

  const o = a.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(base, t);
  o.frequency.linearRampToValueAtTime(base * 1.5, t + 0.22);
  o.frequency.exponentialRampToValueAtTime(base * 0.8, t + dur);

  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 3;
  f.frequency.setValueAtTime(900, t);
  f.frequency.linearRampToValueAtTime(2000, t + 0.25);
  f.frequency.linearRampToValueAtTime(800, t + dur);

  o.connect(f).connect(envelope(a, t, 0.5, dur));
  o.start(t);
  o.stop(t + dur + 0.05);
  tone({ type: 'sawtooth', from: 110 / size, to: 80 / size, dur: 0.6, vol: 0.06, delay: 0.1 });
}
