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
    <canvas class="rc-film"></canvas><canvas class="rc-burn"></canvas><canvas class="rc-bloom"></canvas><span class="rc-flash"></span>`;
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
   The leader stops in the gate and the projector lamp melts it: blisters open in a
   few spots, spread along an uneven front with a white-hot rim, an orange glow and
   a charred brown edge, and merge until the new game shows through the holes.
   The stalled leader frame is redrawn on a canvas so holes can be cut into it; the
   heat glow is drawn on a small canvas and scaled up, which softens it like real glow. */

function hash(x: number, y: number, seed: number) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function valueNoise(x: number, y: number, seed: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function fbm(x: number, y: number, seed: number) {
  let sum = 0, amp = 0.5, freq = 1;
  for (let octave = 0; octave < 4; octave += 1) { sum += amp * valueNoise(x * freq, y * freq, seed + octave); amp /= 2; freq *= 2.1; }
  return sum;
}

/** Burn time of every cell: blisters start at a few points and spread, with an uneven edge. */
function burnField(width: number, height: number) {
  const seed = Math.floor(Math.random() * 1e6);
  const size = Math.max(width, height);
  const random = (n: number) => hash(n, 7, seed);
  const blisters = [{ x: 0.58, y: 0.46, delay: 0 }];
  for (let n = 0; n < 4; n += 1) blisters.push({ x: 0.2 + random(n) * 0.65, y: 0.18 + random(n + 9) * 0.64, delay: 0.1 + random(n + 20) * 0.22 });
  const field = new Float32Array(width * height);
  let max = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let time = Infinity;
      for (const blister of blisters) {
        const distance = Math.hypot(x - blister.x * width, y - blister.y * height) / size;
        time = Math.min(time, distance + blister.delay);
      }
      const scale = width / 180;
      const value = time + (fbm(x / (9 * scale), y / (9 * scale), seed) - 0.5) * 0.34 + (fbm(x / (2.5 * scale), y / (2.5 * scale), seed + 50) - 0.5) * 0.06;
      field[y * width + x] = value;
      max = Math.max(max, value);
    }
  }
  return { field, max, blisters };
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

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
  const canvas = overlay.querySelector<HTMLCanvasElement>('.rc-burn')!;
  const bloom = overlay.querySelector<HTMLCanvasElement>('.rc-bloom')!;
  const viewWidth = window.innerWidth, viewHeight = window.innerHeight;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const width = 260;
  const height = Math.max(80, Math.min(560, Math.round(width * viewHeight / Math.max(1, viewWidth))));
  const maskCanvas = document.createElement('canvas');
  for (const target of [canvas, bloom, maskCanvas]) { target.width = width; target.height = height; }
  film.width = Math.round(viewWidth * ratio);
  film.height = Math.round(viewHeight * ratio);
  const filmContext = film.getContext('2d');
  const context = canvas.getContext('2d');
  const bloomContext = bloom.getContext('2d');
  const maskContext = maskCanvas.getContext('2d');
  const still = paintLeader(overlay, viewWidth, viewHeight, ratio);
  if (!filmContext || !context || !bloomContext || !maskContext || !still) return wait(duration);
  const { field, max, blisters } = burnField(width, height);
  // Melting plastic: a vertex grid over the frame. Film near the burn front swells,
  // then shrinks back from the hole and stretches; the whole strip sags in the heat.
  const cols = Math.max(24, Math.round(viewWidth / 15)), rows = Math.max(16, Math.round(viewHeight / 15));
  // The warp follows a blurred copy of the burn field, so the film bends smoothly.
  const smooth = new Float32Array((cols + 1) * (rows + 1));
  const radius = 4;
  for (let j = 0; j <= rows; j += 1) {
    for (let i = 0; i <= cols; i += 1) {
      const cx = Math.round(i / cols * (width - 1)), cy = Math.round(j / rows * (height - 1));
      let sum = 0, count = 0;
      for (let y = Math.max(0, cy - radius); y <= Math.min(height - 1, cy + radius); y += 2) {
        for (let x = Math.max(0, cx - radius); x <= Math.min(width - 1, cx + radius); x += 2) { sum += field[y * width + x]!; count += 1; }
      }
      smooth[j * (cols + 1) + i] = sum / count;
    }
  }
  const shiftX = new Float32Array((cols + 1) * (rows + 1)), shiftY = new Float32Array((cols + 1) * (rows + 1));
  const reach = Math.max(viewWidth, viewHeight) * 0.045;
  const glow = context.createImageData(width, height);
  const mask = maskContext.createImageData(width, height);
  const start = performance.now();
  return new Promise<void>((resolve) => {
    const frame = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      // A slow blister first, then the heat runs away across the frame.
      const front = Math.pow(progress, 1.7) * (max + 0.16) - 0.02;
      for (let index = 0; index < field.length; index += 1) {
        const d = field[index]! - front;
        const o = index * 4;
        let r = 0, g = 0, b = 0, a = 0, keep = 255;
        if (d <= 0) keep = 0;
        else if (d < 0.014) { const t = d / 0.014; r = 255; g = mix(250, 214, t); b = mix(232, 120, t); a = Math.min(255, t * 900); keep = Math.min(255, t * 600); }
        else if (d < 0.045) { const t = (d - 0.014) / 0.031; r = mix(255, 122, t); g = mix(150, 38, t); b = mix(40, 8, t); a = mix(255, 235, t); }
        else if (d < 0.12) { const t = (d - 0.045) / 0.075; r = mix(70, 40, t); g = mix(30, 22, t); b = 10; a = mix(225, 0, t); }
        else if (d < 0.2) { const t = (d - 0.12) / 0.08; r = 120; g = 70; b = 20; a = mix(70, 0, t); }
        glow.data[o] = r; glow.data[o + 1] = g; glow.data[o + 2] = b; glow.data[o + 3] = a;
        mask.data[o + 3] = keep;
      }
      context.putImageData(glow, 0, 0);
      bloomContext.clearRect(0, 0, width, height);
      bloomContext.drawImage(canvas, 0, 0);
      maskContext.putImageData(mask, 0, 0);
      for (let j = 0; j <= rows; j += 1) {
        for (let i = 0; i <= cols; i += 1) {
          const x = i / cols, y = j / rows;
          const d = smooth[j * (cols + 1) + i]! - front;
          let nearest = blisters[0]!, best = Infinity;
          for (const blister of blisters) {
            const gap = Math.hypot(x - blister.x, (y - blister.y) * viewHeight / viewWidth) + blister.delay;
            if (gap < best) { best = gap; nearest = blister; }
          }
          let dx = (x - nearest.x) * viewWidth, dy = (y - nearest.y) * viewHeight;
          const length = Math.hypot(dx, dy) || 1;
          dx /= length; dy /= length;
          // Pull: the softened film retracts from the hole (strongest right at the rim).
          let push = 0;
          if (d > -0.02 && d < 0.2) push = Math.pow(1 - Math.max(0, d) / 0.2, 2.2) * reach * (0.55 + progress * 0.9);
          // Blister: a swell a little ahead of the front before it bursts.
          if (d > 0.04 && d < 0.26) push -= Math.sin(Math.PI * (d - 0.04) / 0.22) * reach * 0.35 * (1 - progress);
          const wobble = 1 + Math.sin(now / 60 + x * 5 + y * 4) * 0.08;
          const sag = Math.pow(progress, 2) * viewHeight * 0.05 * y;
          const v = j * (cols + 1) + i;
          shiftX[v] = dx * push * wobble;
          shiftY[v] = dy * push * wobble + sag;
        }
      }
      filmContext.globalCompositeOperation = 'source-over';
      filmContext.clearRect(0, 0, film.width, film.height);
      const tileW = viewWidth / cols, tileH = viewHeight / rows;
      for (let j = 0; j < rows; j += 1) {
        for (let i = 0; i < cols; i += 1) {
          const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, e = c + 1;
          // Each tile shows the film from where it was pushed from; edges shared with
          // neighbours keep the picture continuous, so it stretches instead of breaking.
          const left = i * tileW - (shiftX[a]! + shiftX[c]!) / 2, right = (i + 1) * tileW - (shiftX[b]! + shiftX[e]!) / 2;
          const top = j * tileH - (shiftY[a]! + shiftY[b]!) / 2, bottom = (j + 1) * tileH - (shiftY[c]! + shiftY[e]!) / 2;
          const sx = Math.max(0, left), sy = Math.max(0, top);
          const sw = Math.min(viewWidth, right) - sx, sh = Math.min(viewHeight, bottom) - sy;
          if (sw <= 0.5 || sh <= 0.5) continue;
          filmContext.drawImage(still, sx * ratio, sy * ratio, sw * ratio, sh * ratio,
            Math.floor(i * tileW * ratio), Math.floor(j * tileH * ratio), Math.ceil((tileW + 1) * ratio), Math.ceil((tileH + 1) * ratio));
        }
      }
      filmContext.globalCompositeOperation = 'destination-in';
      filmContext.imageSmoothingEnabled = true;
      filmContext.drawImage(maskCanvas, 0, 0, film.width, film.height);
      // The lamp flickers and the stalled film browns in the heat.
      const flicker = 0.88 + Math.random() * 0.3;
      film.style.filter = `sepia(${0.25 + progress * 0.75}) saturate(${1 + progress * 1.4}) brightness(${flicker * (1 - progress * 0.25)}) contrast(${1 + progress * 0.3})`;
      if (progress < 1) requestAnimationFrame(frame); else resolve();
    };
    // First frame now, so the painted film replaces the live leader without a gap.
    frame(start);
    leader.style.visibility = 'hidden';
  });
}
