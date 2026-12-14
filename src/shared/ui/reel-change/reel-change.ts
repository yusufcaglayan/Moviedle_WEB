import './reel-change.css';
import { playProjector, playTwoPop } from './sound';

/**
 * "Reel change": moving between GuessIt games plays like a projectionist
 * switching reels. The cue mark (the "cigarette burn") flashes in the corner
 * of the current picture, an Academy-style countdown leader runs 3 · 2 · 1, the
 * famous two-pop flashes, and the next game burns in through the projector
 * light. The overlay lives on <body>, outside React, so it survives the route
 * change underneath it.
 */

type Navigate = (to: string) => Promise<void> | void;
let navigate: Navigate | null = null;
let running = false;

/** main.tsx hands over the router so the swap happens without a page reload. */
export function registerReelNavigator(fn: Navigate) { navigate = fn; }

export interface ReelDestination { readonly to: string; readonly title: string; readonly reel: number }

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

function build(destination: ReelDestination): HTMLElement {
  const overlay = document.createElement('div');
  overlay.className = 'rc-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = `
    <i class="rc-cue"></i>
    <div class="rc-leader">
      <div class="rc-gate">
        <span class="rc-sprockets rc-sprockets-l"></span><span class="rc-sprockets rc-sprockets-r"></span>
        <div class="rc-frame">
          <span class="rc-ring rc-ring-outer"></span><span class="rc-ring rc-ring-inner"></span>
          <span class="rc-cross"></span><span class="rc-sweep"></span>
          <b class="rc-number">3</b>
          <span class="rc-caption"><small>REEL ${String(destination.reel).padStart(2, '0')} · NOW SHOWING</small><strong></strong></span>
        </div>
        <span class="rc-grain"></span><span class="rc-scratch"></span><span class="rc-scratch rc-scratch-2"></span>
      </div>
    </div>
    <span class="rc-burn"></span><span class="rc-flash"></span>`;
  overlay.querySelector('.rc-caption strong')!.textContent = destination.title;
  return overlay;
}

export async function reelChange(destination: ReelDestination) {
  if (running) return;
  if (!navigate) { window.location.assign(destination.to); return; }
  running = true;
  const root = document.documentElement;
  let overlay: HTMLElement | null = null;
  try {
    if (reducedMotion()) {
      overlay = build(destination);
      overlay.classList.add('rc-simple');
      document.body.append(overlay);
      await wait(220);
      await navigate(destination.to);
      window.scrollTo(0, 0);
      overlay.classList.add('rc-out');
      await wait(260);
      overlay.remove();
      return;
    }
    overlay = build(destination);
    const number = overlay.querySelector<HTMLElement>('.rc-number')!;
    document.body.append(overlay);
    playProjector(2.5);

    // 1. Cue marks flash on the picture that is still showing.
    root.classList.add('rc-cueing');
    overlay.classList.add('is-cue');
    await wait(560);

    // 2. Show every count before switching games, including a full beat on 1.
    overlay.classList.add('is-leader');
    root.classList.remove('rc-cueing');
    await wait(600);
    for (const count of ['2', '1']) {
      number.textContent = count;
      number.animate([{ transform: 'scale(1.12)', opacity: 0.4 }, { transform: 'scale(1)', opacity: 1 }], { duration: 160, easing: 'ease-out' });
      await wait(600);
    }
    await navigate(destination.to);
    window.scrollTo(0, 0);

    // 3. Two-pop: one white frame and a beep, then the new reel burns in.
    playTwoPop();
    overlay.classList.add('is-pop');
    await wait(70);
    overlay.classList.add('is-burn');
    root.classList.add('rc-arriving');
    await wait(760);
    overlay.remove();
    await wait(200);
    root.classList.remove('rc-arriving');
  } finally {
    overlay?.remove();
    root.classList.remove('rc-cueing', 'rc-arriving');
    running = false;
  }
}
