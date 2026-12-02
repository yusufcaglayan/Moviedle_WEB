import { admittedPerforation } from './ticket-tear';

export type PaperMotionKind = 'wrong' | 'correct';
export type PaperPhase = 'intact' | 'holding' | 'ripping' | 'released' | 'complete';

// A hand does not pull at constant speed: short catches between fibres, then release.
const pull = [[0, 0], [.2, .025], [.38, .1], [.53, .25], [.68, .49], [.8, .7], [.9, .88], [1, 1]] as const;
export function ripProgress(time: number): number {
  const t = Math.max(0, Math.min(1, time));
  for (let index = 1; index < pull.length; index++) {
    const before = pull[index - 1]!;
    const after = pull[index]!;
    if (t <= after[0]) {
      const p = (t - before[0]) / (after[0] - before[0]);
      const smooth = p * p * (3 - 2 * p);
      return before[1] + (after[1] - before[1]) * smooth;
    }
  }
  return 1;
}

interface MotionElements {
  stage: HTMLElement;
  source: HTMLElement;
  main: HTMLElement;
  coupon: HTMLElement;
  stamp: HTMLElement;
  top: HTMLElement;
  bottom: HTMLElement;
  bridgeClip: SVGRectElement;
  bridge: SVGGElement;
}

export function playPaperMotion(kind: PaperMotionKind, elements: MotionElements, reduced: boolean) {
  const { stage, source, main, coupon, stamp, top, bottom, bridgeClip, bridge } = elements;
  const animations: Animation[] = [];
  let frame = 0;
  let cancelled = false;
  let finishEarly = false;
  const hold = kind === 'wrong' ? 120 : 140;
  const tearing = kind === 'wrong' ? 420 : 1060;
  const release = hold + tearing;
  const total = reduced ? 140 : release + (kind === 'wrong' ? 160 : 400);
  function animate(element: Element, frames: Keyframe[], duration: number, delay = 0) {
    if (typeof element.animate === 'function') animations.push(element.animate(frames, { duration, delay, fill: 'both', easing: 'linear' }));
  }
  const mobile = source.clientWidth < 600;
  const mainCut = stage.querySelector('clipPath[id$="-main"] path');
  const couponCut = stage.querySelector('clipPath[id$="-coupon"] path');
  function openPerforation(progress: number) {
    const shape = admittedPerforation(progress, main.clientWidth, coupon.clientWidth, source.clientHeight);
    mainCut?.setAttribute('d', shape.main);
    couponCut?.setAttribute('d', shape.coupon);
    for (const paper of [main, coupon]) {
      const edge = paper.querySelector<SVGSVGElement>('.ta-admitted-fibres');
      if (edge) edge.style.clipPath = `inset(0 0 ${(1 - progress) * 100}% 0)`;
    }
    main.querySelectorAll('.ta-admitted-fibres path').forEach((edge) => edge.setAttribute('d', shape.mainEdge));
    coupon.querySelectorAll('.ta-admitted-fibres path').forEach((edge) => edge.setAttribute('d', shape.couponEdge));
  }
  if (kind === 'correct') openPerforation(reduced ? 1 : 0);
  stage.dataset.phase = reduced ? 'complete' : 'holding';
  if (reduced) {
    animate(stage, [{ opacity: .35 }, { opacity: 1 }], 140);
  } else {
    // Let the eye register a whole ticket before the first fibre gives way.
    animate(source, [
      { transform: 'translate3d(0,0,0) scale(1)' },
      { transform: 'translate3d(-1px,0,0) scale(.997,1.002)', offset: .7 },
      { transform: 'translate3d(0,0,0) scale(1)' },
    ], hold);
    if (kind === 'wrong') {
      animate(top, [
        { transform: 'translate3d(0,0,0) rotate(0deg)', offset: 0 },
        { transform: 'translate3d(-.5px,-2px,0) rotate(-.14deg) rotateX(1deg)', offset: .19 },
        { transform: 'translate3d(-1px,-5px,3px) rotate(-.38deg) rotateX(2deg)', offset: .48 },
        { transform: 'translate3d(-2px,-7px,3px) rotate(-.52deg) rotateX(2deg)', offset: .68 },
        { transform: 'translate3d(-5px,-15px,5px) rotate(-1.1deg) rotateX(4deg)', offset: .73, easing: 'cubic-bezier(.12,.8,.3,1)' },
        { transform: 'translate3d(-3px,-6px,0) rotate(-.5deg)', offset: .89 },
        { transform: 'translate3d(-3px,-7px,0) rotate(-.65deg)', offset: 1 },
      ], tearing + 160, hold);
      animate(bottom, [
        { transform: 'translate3d(0,0,0) rotate(0deg)', offset: 0 },
        { transform: 'translate3d(.5px,2px,0) rotate(.13deg) rotateX(-1deg)', offset: .19 },
        { transform: 'translate3d(1px,5px,2px) rotate(.3deg) rotateX(-2deg)', offset: .48 },
        { transform: 'translate3d(2px,7px,3px) rotate(.5deg) rotateX(-2deg)', offset: .68 },
        { transform: 'translate3d(5px,19px,5px) rotate(1.25deg) rotateX(-3deg)', offset: .74, easing: 'cubic-bezier(.15,.8,.3,1)' },
        { transform: 'translate3d(3px,8px,0) rotate(.6deg)', offset: .9 },
        { transform: 'translate3d(3px,9px,0) rotate(.75deg)', offset: 1 },
      ], tearing + 160, hold);
      if (top.parentElement) animate(top.parentElement, [
        { filter: 'drop-shadow(0 1px 1px #0003)' },
        { filter: 'drop-shadow(0 7px 4px #0008)', offset: .74 },
        { filter: 'drop-shadow(0 3px 2px #0005)' },
      ], tearing + 160, hold);
    } else {
      const fall = mobile ? 'translate3d(-3px,110px,25px) rotate(-.8deg) scale(1.1)' : 'translate3d(-8px,106px,28px) rotate(-1.5deg) scale(1.1)';
      // Bend at the attached seam; the contour opens only the broken teeth.
      animate(coupon, [
        { transform: 'rotateY(0deg)', filter: 'drop-shadow(0 0 0 #0000)', offset: 0 },
        { transform: 'rotateY(-3deg)', filter: 'drop-shadow(1px 1px 1px #0002)', offset: .25 },
        { transform: 'rotateY(-8deg)', filter: 'drop-shadow(2px 3px 2px #0004)', offset: .55 },
        { transform: 'rotateY(-13deg)', filter: 'drop-shadow(3px 5px 3px #0005)', offset: tearing / (tearing + 400) },
        { transform: 'translate3d(8px,34px,20px) rotate(4deg) scale(1.04)', filter: 'drop-shadow(3px 7px 4px #0006)', offset: .82, easing: 'cubic-bezier(.16,.8,.3,1)' },
        { transform: fall, filter: 'drop-shadow(0 8px 5px #0005)', offset: 1 },
      ], tearing + 400, hold);
      animate(main, [
        { transform: 'rotateY(0deg)', filter: 'none', offset: 0 },
        { transform: 'rotateY(.4deg)', filter: 'drop-shadow(-1px 1px 1px #0002)', offset: .4 },
        { transform: 'rotateY(1deg)', filter: 'drop-shadow(-2px 3px 2px #0004)', offset: tearing / (tearing + 400) },
        { transform: 'translate3d(0,0,-12px) scale(.987)', filter: 'brightness(.88) saturate(.72)', offset: 1 },
      ], tearing + 400, hold);
      animate(stamp, [
        { transform: 'translate3d(0,5px,0) scale(.85)', visibility: 'hidden', offset: 0 },
        { transform: 'translate3d(0,5px,0) scale(.85)', visibility: 'visible', offset: .02 },
        { transform: 'translate3d(0,-2px,0) scale(1.05)', visibility: 'visible', offset: .6 },
        { transform: 'translate3d(0,0,0) rotate(-10deg) scale(1)', visibility: 'visible', offset: 1 },
      ], 300, release + 100);
      const sheen = coupon.querySelector('.ta-win-glint i');
      if (sheen) animate(sheen, [
        { transform: 'translateX(-160%) skewX(-15deg)', opacity: 0 },
        { opacity: .4, offset: .4 },
        { transform: 'translateX(160%) skewX(-15deg)', opacity: 0 },
      ], 360, release + 40);
    }
  }
  let resolveFinished: () => void;
  const finished = new Promise<void>((resolve) => { resolveFinished = resolve; });
  const start = performance.now();
  function complete() {
    if (kind === 'correct') openPerforation(1);
    stage.dataset.phase = 'complete';
    bridge.style.visibility = 'hidden';
    animations.forEach((animation) => animation.cancel());
    resolveFinished();
  }
  function tick(now: number) {
    if (cancelled) return;
    const elapsed = now - start;
    if (finishEarly || elapsed >= total) { complete(); return; }
    if (reduced) { frame = requestAnimationFrame(tick); return; }
    if (elapsed >= hold) {
      const progress = ripProgress((elapsed - hold) / tearing);
      stage.dataset.phase = progress >= 1 ? 'released' : 'ripping';
      bridge.style.visibility = kind === 'correct' || progress >= 1 ? 'hidden' : 'visible';
      if (kind === 'wrong') {
        bridgeClip.setAttribute('x', String(progress));
        bridgeClip.setAttribute('width', String(1 - progress));
      } else {
        openPerforation(progress);
      }
    }
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  return {
    finished,
    finish() { finishEarly = true; },
    cancel() { cancelled = true; cancelAnimationFrame(frame); animations.forEach((animation) => animation.cancel()); resolveFinished(); },
  };
}
