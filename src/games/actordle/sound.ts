import { soundOn } from '../../shared/ui/reel-change/sound';

/** Actordle's own little sounds, synthesised with Web Audio. They follow the site's projector-sound switch. */
let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (!soundOn() || typeof window === 'undefined' || !('AudioContext' in window)) return null;
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
  return context;
}

function noise(ctx: AudioContext, seconds: number) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  return source;
}

/**
 * A slate clapping shut per clue tile: a dry wooden click with a short paper flick,
 * a little higher for each tile so a row climbs as it turns over.
 * `delays` are seconds from now, one per tile.
 */
export function playTileFlips(delays: readonly number[]) {
  const ctx = audio();
  if (!ctx) return;
  delays.forEach((delay, index) => {
    const at = ctx.currentTime + .02 + delay;
    const flick = noise(ctx, .06);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass'; band.frequency.value = 2400 + index * 180; band.Q.value = 1.4;
    const flickGain = ctx.createGain();
    flickGain.gain.setValueAtTime(0, at);
    flickGain.gain.linearRampToValueAtTime(.16, at + .004);
    flickGain.gain.exponentialRampToValueAtTime(.001, at + .055);
    flick.connect(band).connect(flickGain).connect(ctx.destination);
    flick.start(at);
    const knock = ctx.createOscillator();
    const knockGain = ctx.createGain();
    knock.type = 'triangle';
    knock.frequency.setValueAtTime(320 + index * 26, at);
    knock.frequency.exponentialRampToValueAtTime(140, at + .05);
    knockGain.gain.setValueAtTime(.22, at);
    knockGain.gain.exponentialRampToValueAtTime(.001, at + .07);
    knock.connect(knockGain).connect(ctx.destination);
    knock.start(at); knock.stop(at + .08);
  });
}

function note(ctx: AudioContext, frequency: number, at: number, seconds: number, level: number, type: OscillatorType) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type; osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + .015);
  gain.gain.exponentialRampToValueAtTime(.001, at + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at); osc.stop(at + seconds + .02);
}

/** The star is found: a short brass fanfare, rising to a held chord. */
export function playFanfare(delay = 0) {
  const ctx = audio();
  if (!ctx) return;
  const at = ctx.currentTime + .02 + delay;
  [392, 523.25, 659.25].forEach((frequency, index) => note(ctx, frequency, at + index * .12, .2, .09, 'sawtooth'));
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency) => note(ctx, frequency, at + .38, 1.1, .055, 'triangle'));
  note(ctx, 261.63, at + .38, 1.1, .08, 'sawtooth');
}

/** A clue unlocks: two soft bell tones. */
export function playUnlock(delay = 0) {
  const ctx = audio();
  if (!ctx) return;
  const at = ctx.currentTime + .02 + delay;
  note(ctx, 1318.5, at, .5, .05, 'sine');
  note(ctx, 1760, at + .09, .7, .04, 'sine');
}

/** Giving up: a slow, falling trombone "wah-wah". */
export function playCurtain() {
  const ctx = audio();
  if (!ctx) return;
  const at = ctx.currentTime + .02;
  [196, 185, 174.6, 155.6].forEach((frequency, index) => note(ctx, frequency, at + index * .32, index === 3 ? .9 : .3, .07, 'sawtooth'));
}
