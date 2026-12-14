import { soundOn } from '../../shared/ui/reel-change/sound';

let context: AudioContext | null = null;

/**
 * A soft ticker under the gross counter: short, quiet blips that rise in pitch and
 * spread out as the counter eases to a stop, like a cash register's digits rolling.
 * Follows the site's projector-sound switch. Returns a function that silences the rest.
 */
export function playCountTicks(durationMs: number, ticks = 18): () => void {
  if (!soundOn() || durationMs <= 0 || typeof window === 'undefined' || !('AudioContext' in window)) return () => {};
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
  const ctx = context;
  const start = ctx.currentTime + .02;
  const master = ctx.createGain();
  master.gain.value = 1;
  master.connect(ctx.destination);
  for (let i = 0; i < ticks; i += 1) {
    // The counter follows 1 - (1 - t)^3, so tick when it passes each equal step.
    const at = start + (1 - Math.cbrt(1 - i / ticks)) * durationMs / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 880 + 620 * (i / ticks);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(.045, at + .004);
    gain.gain.exponentialRampToValueAtTime(.001, at + .035);
    osc.connect(gain).connect(master);
    osc.start(at);
    osc.stop(at + .04);
  }
  return () => {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.disconnect();
  };
}
