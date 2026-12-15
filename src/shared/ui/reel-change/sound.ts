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
