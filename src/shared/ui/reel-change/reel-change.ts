import './reel-change.css';
import { playProjector, playTwoPop } from './sound';
import { glFilmBurn, type Blister } from './film-burn-gl';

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
    <canvas class="rc-film"></canvas><span class="rc-flash"></span>`;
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
    // Dev only: localStorage 'rc-slow' = 8 plays the burn eight times slower, to inspect it.
    await filmBurn(overlay, 1150 * (import.meta.env.DEV ? Number(localStorage.getItem('rc-slow')) || 1 : 1));
    overlay.remove();
    await wait(200);
    root.classList.remove('rc-arriving');
  } finally {
    overlay?.remove();
    root.classList.remove('rc-cueing', 'rc-arriving');
    running = false;
  }
}

/* ── Film burn ───────────────────────────────────────────────
   The leader stops in the gate and the projector lamp melts it. The stalled frame is
   repainted on a canvas and handed to a WebGL shader (film-burn-gl.ts) that burns,
   melts and lights it per pixel, so the new game shows through the holes. */

function hash(x: number, y: number, seed: number) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Where the film starts to blister: the first spot near the centre, a few more after it. */
function makeBlisters(): Blister[] {
  const seed = Math.floor(Math.random() * 1e6);
  const random = (n: number) => hash(n, 7, seed);
  const blisters: Blister[] = [{ x: 0.56 + random(40) * 0.06, y: 0.42 + random(41) * 0.08, delay: 0 }];
  for (let n = 0; n < 4; n += 1) blisters.push({ x: 0.18 + random(n) * 0.66, y: 0.16 + random(n + 9) * 0.66, delay: 0.12 + random(n + 20) * 0.2 });
  return blisters;
}

/** The leader frame as it stands when the film stalls, painted on a canvas (mirrors reel-change.css). */
function paintLeader(overlay: HTMLElement, width: number, height: number, ratio: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.scale(ratio, ratio);
  const vmin = Math.min(width, height) / 100;
  const clamp = (min: number, value: number, max: number) => Math.min(max, Math.max(min, value));
  c.fillStyle = '#110f0c';
  c.fillRect(0, 0, width, height);
  const sprocket = clamp(28, width * 0.04, 54);
  c.fillStyle = '#e9dcc0';
  c.globalAlpha = 0.8;
  for (let y = 0; y < height; y += 44) {
    c.fillRect(sprocket * 0.27, y, sprocket * 0.46, 22);
    c.fillRect(width - sprocket * 0.73, y, sprocket * 0.46, 22);
  }
  c.globalAlpha = 1;
  const inX = clamp(40, width * 0.06, 80), inY = height * 0.04;
  const fw = width - inX * 2, fh = height - inY * 2, cx = width / 2, cy = inY + fh * 0.46;
  c.save();
  c.beginPath();
  c.roundRect(inX, inY, fw, fh, 22);
  c.clip();
  const far = Math.hypot(Math.max(cx - inX, inX + fw - cx), Math.max(cy - inY, inY + fh - cy));
  const paper = c.createRadialGradient(cx, cy, 0, cx, cy, far);
  paper.addColorStop(0, '#efe4cb'); paper.addColorStop(0.46, '#cdbd9c'); paper.addColorStop(0.78, '#8d7d62'); paper.addColorStop(1, '#4b4131');
  c.fillStyle = paper;
  c.fillRect(inX, inY, fw, fh);
  const vignette = c.createRadialGradient(cx, cy, far * 0.55, cx, cy, far);
  vignette.addColorStop(0, '#1f170d00'); vignette.addColorStop(1, '#1f170dbb');
  c.fillStyle = vignette;
  c.fillRect(inX, inY, fw, fh);
  c.strokeStyle = '#1b1510';
  c.lineWidth = Math.max(4, 0.7 * vmin);
  for (const radius of [37 * vmin, 29 * vmin]) { c.beginPath(); c.arc(cx, cy, radius, 0, Math.PI * 2); c.stroke(); }
  c.globalAlpha = 0.8;
  c.lineWidth = Math.max(2, 0.35 * vmin);
  c.beginPath(); c.moveTo(inX, cy); c.lineTo(inX + fw, cy); c.moveTo(cx, inY); c.lineTo(cx, inY + fh); c.stroke();
  c.globalAlpha = 1;
  c.fillStyle = '#15110d';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `700 ${46 * vmin}px Georgia, 'Times New Roman', serif`;
  c.fillText(overlay.querySelector('.rc-number')?.textContent ?? '1', cx, inY + fh / 2 - fh * 0.04);
  c.fillStyle = '#241b12';
  c.textBaseline = 'alphabetic';
  const titleSize = clamp(22, width * 0.034, 42), labelSize = clamp(11, width * 0.013, 15);
  const bottom = inY + fh * 0.95;
  c.font = `italic 400 ${titleSize}px Georgia, 'Times New Roman', serif`;
  c.fillText(overlay.querySelector('.rc-caption strong')?.textContent ?? '', cx, bottom - titleSize * 0.2);
  c.font = `700 ${labelSize}px 'Courier New', monospace`;
  if ('letterSpacing' in c) (c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${labelSize * 0.28}px`;
  c.fillText(overlay.querySelector('.rc-caption small')?.textContent ?? '', cx, bottom - titleSize * 1.2 - 4);
  c.restore();
  return canvas;
}

function filmBurn(overlay: HTMLElement, duration: number) {
  const leader = overlay.querySelector<HTMLElement>('.rc-leader')!;
  const film = overlay.querySelector<HTMLCanvasElement>('.rc-film')!;
  const viewWidth = window.innerWidth, viewHeight = window.innerHeight;
  // Sharp on any screen, but capped so phones keep a smooth frame rate.
  const ratio = Math.min(window.devicePixelRatio || 1, viewWidth * viewHeight > 1_600_000 ? 1 : 1.75);
  film.width = Math.round(viewWidth * ratio);
  film.height = Math.round(viewHeight * ratio);
  const still = paintLeader(overlay, viewWidth, viewHeight, ratio);
  const draw = still ? glFilmBurn(film, still, makeBlisters(), viewWidth, viewHeight) : null;
  if (!draw) {
    // No WebGL: the leader simply fades out over the new game.
    overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: duration * 0.6, easing: 'ease-in', fill: 'forwards' });
    return wait(duration * 0.6);
  }
  const start = performance.now();
  return new Promise<void>((resolve) => {
    const frame = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      draw(progress, (now - start) / 1000);
      if (progress < 1) requestAnimationFrame(frame); else resolve();
    };
    // First frame now, so the painted film replaces the live leader without a gap.
    frame(start);
    leader.style.visibility = 'hidden';
  });
}
