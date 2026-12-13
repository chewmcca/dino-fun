// Background music: an original, cheerful 8-bar loop synthesised live with
// Web Audio, so there are no music files. Marimba-ish melody, bouncy bass,
// "stomp stomp" dino-footstep drum on the beat and a soft shaker.
//
// Notes are scheduled slightly ahead on the audio clock (a lookahead
// scheduler) rather than fired from setTimeout, so the rhythm stays steady
// even when the page is busy animating.

import { output } from './sound.js';

const BPM = 100;
const STEP = 60 / BPM / 2; // seconds per eighth note
const LOOKAHEAD = 0.25; // schedule this far ahead
const VOLUME = 0.16;
const DUCKED = 0.04; // while the voice is speaking

const MIDI = { D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76 };
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// One string per bar, eight eighth-note steps each; '-' is a rest.
// Chords: C, Am, F, G, played twice with a different tune the second time.
const MELODY = [
  'E4 - G4 - A4 G4 E4 -',
  'C5 - A4 - G4 - E4 -',
  'A4 - C5 - A4 G4 F4 -',
  'G4 - E4 - D4 - - -',
  'G4 - E4 - G4 - C5 -',
  'A4 - C5 - E5 - C5 -',
  'A4 - F4 - A4 - C5 -',
  'B4 - D5 - B4 G4 - -',
].map((bar) => bar.split(' ').map((n) => (n === '-' ? null : MIDI[n])));
// C3 A2 F2 G2: any lower and tablet/laptop speakers can't play it.
const BASS_ROOTS = [48, 45, 41, 43, 48, 45, 41, 43];
const STEPS = MELODY.length * 8;

let enabled = loadEnabled();
let playing = false;
let timer = null;
let step = 0;
let nextTime = 0;
let bus = null;
let ducked = false;

function loadEnabled() {
  try {
    return localStorage.getItem('dino-fun-music') !== 'off';
  } catch {
    return true;
  }
}

function saveEnabled() {
  try {
    localStorage.setItem('dino-fun-music', enabled ? 'on' : 'off');
  } catch {
    // Private mode etc.: the setting just won't stick.
  }
}

function graph() {
  const o = output();
  if (!o) return null;
  if (!bus) {
    bus = o.ctx.createGain();
    bus.gain.value = 0;
    bus.connect(o.master);
  }
  return o;
}

function fadeTo(value) {
  const o = graph();
  if (o) bus.gain.setTargetAtTime(value, o.ctx.currentTime, 0.2);
}

const level = () => (ducked ? DUCKED : VOLUME);

// ---- Instruments ----

function envelope(ctx, t, peak, decay) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  g.connect(bus);
  return g;
}

function osc(ctx, type, freq, t, dur, dest) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.connect(dest);
  o.start(t);
  o.stop(t + dur + 0.05);
  return o;
}

/** Wooden mallet: a sine plus a quick, quiet overtone four times higher. */
function marimba({ ctx }, freq, t) {
  osc(ctx, 'sine', freq, t, 0.4, envelope(ctx, t, 0.5, 0.4));
  osc(ctx, 'sine', freq * 4, t, 0.08, envelope(ctx, t, 0.08, 0.08));
}

function bass({ ctx }, freq, t) {
  osc(ctx, 'triangle', freq, t, 0.35, envelope(ctx, t, 0.55, 0.35));
}

/** A big soft footstep: a low sine thud that drops in pitch. */
function stomp({ ctx }, t, strength) {
  const o = osc(ctx, 'sine', 120, t, 0.2, envelope(ctx, t, 0.7 * strength, 0.2));
  o.frequency.exponentialRampToValueAtTime(42, t + 0.15);
}

function shaker({ ctx, noiseBuffer }, t) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 6000;
  src.connect(hp).connect(envelope(ctx, t, 0.12, 0.05));
  src.start(t, Math.random() * 0.5);
  src.stop(t + 0.08);
}

function playStep(o, i, t) {
  const bar = Math.floor(i / 8);
  const s = i % 8;
  const note = MELODY[bar][s];
  if (note != null) marimba(o, hz(note), t);
  if (s === 0) bass(o, hz(BASS_ROOTS[bar]), t);
  if (s === 4) bass(o, hz(BASS_ROOTS[bar] + 7), t);
  if (s === 0 || s === 4) stomp(o, t, s === 0 ? 1 : 0.7);
  if (s % 2 === 1) shaker(o, t);
}

function schedule() {
  const o = graph();
  if (!o) return;
  // After the tab was throttled, skip ahead instead of firing a burst of
  // late notes all at once.
  if (nextTime < o.ctx.currentTime) nextTime = o.ctx.currentTime + 0.05;
  while (nextTime < o.ctx.currentTime + LOOKAHEAD) {
    playStep(o, step, nextTime);
    step = (step + 1) % STEPS;
    nextTime += STEP;
  }
}

// ---- Public API ----

/** Start the loop if music is switched on. Safe to call repeatedly. */
export function start() {
  if (!enabled || playing || document.hidden) return;
  const o = graph();
  if (!o) return;
  playing = true;
  step = 0;
  nextTime = o.ctx.currentTime + 0.1;
  fadeTo(level());
  schedule();
  timer = setInterval(schedule, 60);
}

function stop() {
  if (!playing) return;
  playing = false;
  clearInterval(timer);
  fadeTo(0);
}

export const isOn = () => enabled;

/** Flip music on/off, remember it on this device, and return the new state. */
export function toggle() {
  enabled = !enabled;
  saveEnabled();
  if (enabled) start();
  else stop();
  return enabled;
}

/** Turn the music down while the voice is talking, back up after. */
export function setDucked(on) {
  ducked = on;
  if (playing) fadeTo(level());
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop();
  else start();
});
