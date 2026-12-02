import { afterEach, describe, expect, it, vi } from 'vitest';
import { playPaperMotion } from './paper-motion';

function harness() {
  let frame: FrameRequestCallback = () => {};
  const animations: { element: string; frames: Keyframe[]; options: KeyframeAnimationOptions }[] = [];
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { frame = callback; return 1; });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.spyOn(performance, 'now').mockReturnValue(0);
  const element = (name: string) => ({
    clientWidth: name === 'coupon' ? 128 : 900, clientHeight: 480, dataset: {} as Record<string, string>, style: {}, parentElement: null,
    querySelector: () => null, querySelectorAll: () => [], setAttribute: vi.fn(),
    animate: (frames: Keyframe[], options: KeyframeAnimationOptions) => { animations.push({ element: name, frames, options }); return { cancel: vi.fn() }; },
  });
  const nodes = Object.fromEntries(['stage', 'source', 'main', 'coupon', 'stamp', 'top', 'bottom', 'bridgeClip', 'bridge'].map((name) => [name, element(name)])) as unknown as Parameters<typeof playPaperMotion>[1];
  return { nodes, animations, tick: (time: number) => frame(time) };
}
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('shared ticket motion lifecycle', () => {
  it('keeps wrong guesses visible as two fragments and finishes at 700 ms', async () => {
    const h = harness();
    const motion = playPaperMotion('wrong', h.nodes, false);
    expect(h.nodes.stage.dataset.phase).toBe('holding');
    h.tick(300);
    expect(h.nodes.stage.dataset.phase).toBe('ripping');
    expect(h.animations.some((animation) => animation.element === 'top')).toBe(true);
    expect(h.animations.some((animation) => animation.element === 'bottom')).toBe(true);
    expect(h.animations.some((animation) => animation.element === 'stamp')).toBe(false);
    h.tick(700);
    await motion.finished;
    expect(h.nodes.stage.dataset.phase).toBe('complete');
  });
  it('flexes the admitted stub before release, without showing the rectangular bridge', async () => {
    const h = harness();
    const motion = playPaperMotion('correct', h.nodes, false);
    h.tick(800);
    expect(h.nodes.stage.dataset.phase).toBe('ripping');
    expect(h.nodes.bridge.style.visibility).toBe('hidden');
    const seal = h.animations.find((animation) => animation.element === 'stamp');
    expect(seal?.options.delay).toBeGreaterThanOrEqual(1200);
    expect(h.animations.find((animation) => animation.element === 'coupon')?.frames.some((frame) => String(frame.transform).includes('rotateY'))).toBe(true);
    h.tick(1600);
    await motion.finished;
    expect(h.nodes.stage.dataset.phase).toBe('complete');
  });
  it('uses only a short fade for reduced motion and can be cancelled safely', async () => {
    const h = harness();
    const motion = playPaperMotion('correct', h.nodes, true);
    expect(h.animations).toHaveLength(1);
    expect(h.animations[0]?.element).toBe('stage');
    expect(h.animations[0]?.options.duration).toBe(140);
    motion.cancel();
    await motion.finished;
    expect(h.nodes.stage.dataset.phase).toBe('complete');
  });
});
