import { useState } from 'react';

/** Optional projector sounds, synthesised with Web Audio. Off until the player turns them on. */
const KEY = 'guessit:sound';
let context: AudioContext | null = null;

export function soundOn(): boolean {
  try { return localStorage.getItem(KEY) === 'on'; } catch { return false; }
}

export function useSound() {
  const [on, setOn] = useState(soundOn);
  function toggle() {
    const next = !on;
    setOn(next);
    try { localStorage.setItem(KEY, next ? 'on' : 'off'); } catch { /* Optional preference. */ }
    if (next) playStamp();
  }
  return { on, toggle };
}

function audio(): AudioContext | null {
  if (!soundOn() || typeof window === 'undefined' || !('AudioContext' in window)) return null;
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
  return context;
}

function noiseBuffer(ctx: AudioContext, seconds: number) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** The clatter of a projector running at 24 frames a second. */
export function playProjector(seconds: number) {
  const ctx = audio();
  if (!ctx) return;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx, seconds);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass'; band.frequency.value = 1800; band.Q.value = .8;
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0, now);
  for (let frame = 0; frame < seconds * 24; frame += 1) {
    const t = now + frame / 24;
    const level = .07 * Math.min(1, frame / 6, (seconds * 24 - frame) / 8);
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(.002, t + .03);
  }
  source.connect(band).connect(gain).connect(ctx.destination);
  source.start(now);
}

function tone(frequency: number, seconds: number, level: number, type: OscillatorType = 'sine') {
  const ctx = audio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type; osc.frequency.value = frequency;
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(level, now);
  gain.gain.exponentialRampToValueAtTime(.001, now + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now); osc.stop(now + seconds);
}

/** The 1 kHz beep on the "2" of a countdown leader. */
export const playTwoPop = () => tone(1000, .045, .18);
/** A rubber stamp landing on a ticket. */
export const playStamp = () => tone(95, .14, .5, 'triangle');
/** Wrong answer: a low buzz. */
export const playMiss = () => tone(130, .28, .12, 'sawtooth');

function click(frequency: number, seconds: number, level: number, instrument: OscillatorType) {
  const ctx = audio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = instrument; osc.frequency.value = frequency;
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(level, now + .002);
  gain.gain.exponentialRampToValueAtTime(.001, now + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now); osc.stop(now + seconds);
}

/** A small paper rustle (hovering a ticket): a short, soft, band-limited hiss. */
export function playRustle(level = 1) {
  const ctx = audio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const seconds = .1 + Math.random() * .05;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx, seconds);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 2200 + Math.random() * 1400;
  band.Q.value = 1.4;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(.07 * level, now + .012);
  gain.gain.exponentialRampToValueAtTime(.001, now + seconds);
  source.connect(band).connect(gain).connect(ctx.destination);
  source.start(now);
}

/** A paper ticket tearing across (a wrong guess landing). */
export function playTear() {
  const ctx = audio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx, .34);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.setValueAtTime(3800, now);
  band.frequency.exponentialRampToValueAtTime(1400, now + .22);
  band.Q.value = 2.2;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(.22, now + .03);
  gain.gain.setValueAtTime(.22, now + .09);
  gain.gain.exponentialRampToValueAtTime(.001, now + .32);
  // The rip crackles: step the gain down a few times while it runs.
  for (let step = 0; step < 6; step += 1) {
    const t = now + .1 + step * .035;
    gain.gain.setValueAtTime(.22 - step * .033, t);
  }
  source.connect(band).connect(gain).connect(ctx.destination);
  source.start(now);
}

/**
 * One mechanical snap of a plastic torch switch: a sharp, bright transient from the
 * contact, a tiny spring "tick" a few milliseconds later, and a short hollow thump
 * from the casing. No tones, so it reads as a physical click rather than a beep.
 */
function switchSnap(ctx: AudioContext, at: number, level: number, brightness: number) {
  const snap = (start: number, seconds: number, freq: number, q: number, peak: number) => {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx, seconds);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass'; band.frequency.value = freq; band.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(peak, start + .0008);
    gain.gain.exponentialRampToValueAtTime(.0008, start + seconds);
    source.connect(band).connect(gain).connect(ctx.destination);
    source.start(start); source.stop(start + seconds + .01);
  };
  // The contact: a very short, bright crack.
  snap(at, .012, 3400 * brightness, 1.1, .5 * level);
  // The spring settling a moment later: smaller and higher.
  snap(at + .006, .008, 5200 * brightness, 2.5, .18 * level);
  // The casing: a hollow, quickly damped body knock.
  const body = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  body.type = 'sine';
  body.frequency.setValueAtTime(260 * brightness, at);
  body.frequency.exponentialRampToValueAtTime(150 * brightness, at + .03);
  bodyGain.gain.setValueAtTime(0, at);
  bodyGain.gain.linearRampToValueAtTime(.22 * level, at + .001);
  bodyGain.gain.exponentialRampToValueAtTime(.0008, at + .035);
  body.connect(bodyGain).connect(ctx.destination);
  body.start(at); body.stop(at + .04);
}

/** The usher clicking a torch: the switch pressed down, then released a beat later. */
export function playFlashlight() {
  const ctx = audio();
  if (!ctx) return;
  const now = ctx.currentTime + .005;
  switchSnap(ctx, now, 1, 1);
  switchSnap(ctx, now + .11 + Math.random() * .03, .6, 1.18);
}

/** A short wooden tick: a mouse or key click on buttons and fields. */
export const playClick = () => click(420, .05, .16, 'triangle');
/** A small rise-and-settle chime: a hint is revealed. */
export function playHint() {
  click(740, .16, .18, 'sine');
  window.setTimeout(() => click(1110, .22, .14, 'sine'), 90);
}

let lastHover = 0;
/** Soft hover swish for buttons, throttled so sweeping the pointer does not machine-gun it. */
export function playHover() {
  const now = performance.now();
  if (now - lastHover < 120) return;
  lastHover = now;
  const ctx = audio();
  if (!ctx) return;
  const t = ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx, .08);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 1100;
  band.Q.value = 1.1;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(.035, t + .015);
  gain.gain.exponentialRampToValueAtTime(.001, t + .075);
    source.connect(band).connect(gain).connect(ctx.destination);
  source.start(t);
}
