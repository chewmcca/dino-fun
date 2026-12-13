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

/** A heavy footstep: a low thud that drops in pitch, with a little scuff. */
export function stomp(delay = 0) {
  tone({ from: 120, to: 40, dur: 0.22, vol: 0.55, delay });
  noise({ dur: 0.08, vol: 0.2, freq: 220, delay });
}

/** Three whooshing wing flaps. */
export function flap() {
  for (const d of [0, 0.28, 0.56]) noise({ dur: 0.16, vol: 0.35, freq: 900, q: 0.6, delay: d });
}

/** A short grumpy snort: a puff of breath over a low falling grunt. */
export function snort() {
  noise({ dur: 0.25, vol: 0.5, freq: 700, q: 0.8 });
  tone({ type: 'sawtooth', from: 180, to: 90, dur: 0.3, vol: 0.12 });
}

/** A contented purring rumble: low noise throbbing about 25 times a second. */
export function purr() {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  const dur = 1.3;
  const src = a.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const lowpass = a.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 350;
  const throb = a.createGain();
  throb.gain.value = 0.5;
  const lfo = a.createOscillator();
  lfo.frequency.value = 25;
  const depth = a.createGain();
  depth.gain.value = 0.5;
  lfo.connect(depth).connect(throb.gain);
  src.connect(lowpass).connect(throb).connect(envelope(a, t, 0.7, dur));
  for (const n of [src, lfo]) {
    n.start(t);
    n.stop(t + dur + 0.05);
  }
}

/** `size` > 1 is deeper and longer (big dinos), < 1 higher and snappier. */
export function roar(size = 1, meowInstead = false) {
  if (meowInstead) return meow(size);
  const a = audio();
  if (a) roarInto(a, master, noiseBuffer, a.currentTime, size);
}

/** Soft-clipping curve: rounds off the peaks for a gritty, throaty edge. */
function gritCurve(amount) {
  const n = 1024;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x));
  }
  return curve;
}

/**
 * Synthesises an authentic dinosaur roar:
 * - two slightly detuned sawtooths plus breath noise as the voice;
 * - a growl: fast, uneven throbbing in loudness, like a rumbling throat;
 * - grit from soft distortion;
 * - a steady "aaarrr" vowel from two broad band-pass filters;
 * - pitch that sags a little, and a swell-hold-fade loudness shape.
 *
 * Takes the context and destination so it can also be rendered offline.
 */
export function roarInto(a, dest, noiseBuf, t, size = 1) {
  const dur = 0.8 + 0.45 * size;
  const f0 = 85 / size; // fundamental: low and rumbly
  const shift = 1 / Math.sqrt(size); // bigger animal, lower vowel
  const sources = [];

  // Loudness shape: quick swell, hold, then fade out.
  const out = a.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(0.5, t + 0.12);
  out.gain.setValueAtTime(0.5, t + dur * 0.55);
  out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  out.connect(dest);

  // Gentle low-pass so the distortion doesn't fizz.
  const lowpass = a.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 2400 * shift;
  lowpass.Q.value = 0.5;
  lowpass.connect(out);

  // Grit, then the "aah" vowel: two broad formants mixed together.
  const grit = a.createWaveShaper();
  grit.curve = gritCurve(12);
  for (const [freq, q, level] of [
    [520, 1.1, 1.0],
    [1150, 1.6, 0.55],
  ]) {
    const bp = a.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq * shift;
    bp.Q.value = q;
    const g = a.createGain();
    g.gain.value = level;
    grit.connect(bp).connect(g).connect(lowpass);
  }

  // Growl: loudness throbbing about 30 times a second, at two slightly
  // different rates that beat against each other so it's uneven.
  const growl = a.createGain();
  growl.gain.value = 0.55;
  growl.connect(grit);
  for (const [rate, depth] of [
    [31, 0.3],
    [23, 0.2],
  ]) {
    const lfo = a.createOscillator();
    lfo.frequency.value = rate * shift;
    const d = a.createGain();
    d.gain.value = depth;
    lfo.connect(d).connect(growl.gain);
    sources.push(lfo);
  }

  // Voice: two detuned sawtooths whose pitch sags a little over the roar.
  for (const detune of [1, 1.013]) {
    const o = a.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0 * 1.08 * detune, t);
    o.frequency.linearRampToValueAtTime(f0 * 1.12 * detune, t + 0.2);
    o.frequency.linearRampToValueAtTime(f0 * 0.85 * detune, t + dur);
    const g = a.createGain();
    g.gain.value = 0.5;
    o.connect(g).connect(growl);
    sources.push(o);
  }

  // Breath: looping noise mixed in with the tones.
  const breath = a.createBufferSource();
  breath.buffer = noiseBuf;
  breath.loop = true;
  const breathLevel = a.createGain();
  breathLevel.gain.value = 0.35;
  breath.connect(breathLevel).connect(growl);
  sources.push(breath);

  for (const n of sources) {
    n.start(t);
    n.stop(t + dur + 0.05);
  }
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
