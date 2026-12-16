import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { admittedPerforation, couponPerforation, mainPerforation, mainPerforationEdge, couponPerforationEdge, tearGeometry } from './ticket-tear';
import { playPaperMotion } from './paper-motion';
import { translator, type TicketLanguage as PreviewLanguage } from './language';
import './ticket-preview.css';
import './ticket-animation.css';
export type Kind = 'wrong' | 'correct';
export interface Run { readonly id: number; readonly reducedMotion: boolean }
export interface TicketFeature { readonly key: string; readonly label: string; readonly value: string; readonly status: 'match' | 'partial' | 'miss' | 'unknown'; readonly direction?: 'up' | 'down' }
export interface TicketGuess { readonly id: string; readonly title: string; readonly number: string; readonly features: readonly TicketFeature[] }
/** What a custom paper must wire up so the tear and stub motions can work on it. */
export interface PaperSlots {
  readonly admitted: boolean;
  /** The part left of the perforation. */
  readonly mainRef?: RefObject<HTMLDivElement | null>;
  /** The stub right of the perforation (torn off when the film is found). */
  readonly couponRef?: RefObject<HTMLElement | null>;
  /** The winner's stamp, shown once the stub is torn off. */
  readonly stampRef?: RefObject<HTMLDivElement | null>;
  /** An element whose vertical centre (top + 20px) is where a wrong ticket rips. */
  readonly guideRef?: RefObject<HTMLDivElement | null>;
  /** clip-path ids for the opening perforation, applied to main and stub. */
  readonly mainCut?: string;
  readonly couponCut?: string;
}
export type PaperRenderer = (slots: PaperSlots) => ReactNode;

/** Light torn fibres along the perforation, inside main and stub while the stub tears off. */
export function MainFibres() {
  return <svg className="ta-admitted-fibres" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path d={mainPerforationEdge} fill="none" stroke="#fff9e9" strokeWidth="3" vectorEffect="non-scaling-stroke" /><path d={mainPerforationEdge} fill="none" stroke="#eadbc0" strokeWidth="1" strokeDasharray="1 3 2 4" vectorEffect="non-scaling-stroke" /></svg>;
}
export function CouponFibres() {
  return <svg className="ta-admitted-fibres" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path d={couponPerforationEdge} fill="none" stroke="#fff9e9" strokeWidth="3" vectorEffect="non-scaling-stroke" /><path d={couponPerforationEdge} fill="none" stroke="#eadbc0" strokeWidth="1" strokeDasharray="2 2 1 4" vectorEffect="non-scaling-stroke" /></svg>;
}
function Paper({ guess, language, admitted = false, couponRef, stampRef, mainRef, guideRef, mainCut, couponCut, screening = '0248' }: {
  guess: TicketGuess;
  screening?: string;
  language: PreviewLanguage;
  admitted?: boolean;
  couponRef?: RefObject<HTMLElement | null>;
  stampRef?: RefObject<HTMLDivElement | null>;
  mainRef?: RefObject<HTMLDivElement | null>;
  guideRef?: RefObject<HTMLDivElement | null>;
  mainCut?: string;
  couponCut?: string;
}) {
  const inkId = `ink-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const t = translator(language);
  return <div className="ta-paper">
    <div className="ta-paper-main" ref={mainRef} style={mainCut ? { clipPath: `url(#${mainCut})` } : undefined}>
      {mainCut && <svg className="ta-admitted-fibres" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path d={mainPerforationEdge} fill="none" stroke="#fff9e9" strokeWidth="3" vectorEffect="non-scaling-stroke" /><path d={mainPerforationEdge} fill="none" stroke="#eadbc0" strokeWidth="1" strokeDasharray="1 3 2 4" vectorEffect="non-scaling-stroke" /></svg>}
      <div className="ta-paper-top"><span>GUESSIT CINEMA CLUB</span><span>{t('GUESS', 'TAHMİN')} / {guess.number}</span></div>
      <div className="ta-film-title"><span>{t('DAILY SCREENING', 'GÜNLÜK GÖSTERİM')} · {screening}</span><h3>{guess.title}</h3><p>{admitted ? t('Film found. Enjoy the show.', 'Filmi buldun. İyi seyirler.') : t('Every ticket holds a story.', 'Her bilet, hikâyenin bir parçası.')}</p></div>
      <dl className="ta-features ta-numeric">{guess.features.slice(0, 4).map((feature) => <div key={feature.key} className={`tp-feature tp-${feature.status}`}><dt>{feature.label}</dt><dd>{feature.value}<span aria-label={feature.status === 'unknown' ? t('Insufficient data', 'Veri eksik') : feature.status === 'match' ? t('Match', 'Eşleşiyor') : t('Mismatch', 'Eşleşmiyor')}>{feature.direction === 'up' ? '↑' : feature.direction === 'down' ? '↓' : feature.status === 'unknown' ? '?' : '✓'}</span></dd></div>)}</dl>
      <div ref={guideRef} className="ta-tear-guide" />
      <dl className="ta-features ta-categorical">{guess.features.slice(4).map((feature) => <div key={feature.key} className={`tp-feature tp-${feature.status}`}><dt>{feature.label}</dt><dd>{feature.value}<span aria-label={feature.status === 'unknown' ? t('Insufficient data', 'Veri eksik') : feature.status === 'match' ? t('Match', 'Eşleşiyor') : feature.status === 'partial' ? t('Partial match', 'Kısmi eşleşme') : t('Mismatch', 'Eşleşmiyor')}>{feature.status === 'match' ? '✓' : feature.status === 'partial' ? '≈' : feature.status === 'unknown' ? '?' : '×'}</span></dd></div>)}</dl>
      <div className="ta-paper-bottom"><span>GI—{screening}—{guess.number}<br />KEEP YOUR TICKET</span></div>
      <div ref={stampRef} className="ta-used-stamp" aria-hidden="true"><svg viewBox="0 0 160 72" width="120" height="54" fill="none"><defs><filter id={inkId}><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" result="noise" /><feComposite in="SourceGraphic" in2="noise" operator="arithmetic" k1="0" k2="1" k3="-.18" k4="0" /></filter></defs><g filter={`url(#${inkId})`} stroke="currentColor"><path d="M14 37l12 12 23-27" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /><text x="102" y="44" textAnchor="middle" fill="currentColor" stroke="none" fontSize="23" fontWeight="900" fontFamily="Arial, sans-serif" letterSpacing="1">WINNER</text></g></svg></div>
    </div>
    <aside ref={couponRef} className="ta-coupon" style={couponCut ? { clipPath: `url(#${couponCut})` } : undefined} aria-label={`${t('Control stub', 'Kontrol kuponu')} ${guess.number}`}>
      {couponCut && <svg className="ta-admitted-fibres" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path d={couponPerforationEdge} fill="none" stroke="#fff9e9" strokeWidth="3" vectorEffect="non-scaling-stroke" /><path d={couponPerforationEdge} fill="none" stroke="#eadbc0" strokeWidth="1" strokeDasharray="2 2 1 4" vectorEffect="non-scaling-stroke" /></svg>}
      <span className="ta-win-glint" aria-hidden="true"><i /></span><span className="ta-coupon-admit">ADMIT ONE</span><strong>{guess.number}</strong><span className="ta-coupon-note">GUESSIT<br />CINEMA CLUB</span>
      <div className="ta-coupon-barcode" aria-hidden="true" /><span className="ta-coupon-serial">{screening}—{guess.number}</span><span className="ta-coupon-keep">KEEP THIS STUB</span>
    </aside>
  </div>;
}

/** `overlay` is drawn on top of the ticket stage (outside the torn paper copies), e.g. an info button over the stub. */
/** `paper` swaps in a different ticket design; the tear (wrong) and stub (correct) motions stay the same. */
export function AnimatedMovieTicket({ kind, run, onComplete, language, guess, restored = false, screening = 'DAILY', overlay, paper }: { kind: Kind; run: Run | null; onComplete: (kind: Kind) => void; language: PreviewLanguage; guess: TicketGuess; restored?: boolean; screening?: string; overlay?: ReactNode; paper?: PaperRenderer }) {
  const id = `tear-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const source = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bridgeClip = useRef<SVGRectElement>(null);
  const bridge = useRef<SVGGElement>(null);
  const bridgePaper = useRef<SVGRectElement>(null);
  const bridgeCoupon = useRef<SVGRectElement>(null);
  const bridgePerforation = useRef<SVGPathElement>(null);
  const guide = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const coupon = useRef<HTMLElement>(null);
  const stamp = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLDivElement>(null);
  const topPath = useRef<SVGPathElement>(null);
  const bottomPath = useRef<SVGPathElement>(null);
  const topEdge = useRef<SVGPathElement>(null);
  const bottomEdge = useRef<SVGPathElement>(null);
  const fibres = useRef<SVGPathElement>(null);
  const [settled, setSettled] = useState(restored);
  const t = translator(language);

  // The bridge is real unbroken paper ahead of the moving rip front.
  useLayoutEffect(() => {
    if (!source.current || !guide.current) return;
    const measure = () => {
      if (!source.current || !guide.current) return;
      const paper = source.current.getBoundingClientRect();
      const seam = (guide.current.getBoundingClientRect().top + 20 - paper.top) / paper.height;
      const geometry = tearGeometry(seam, kind === 'wrong' ? paper.height * .75 : paper.height);
      topPath.current?.setAttribute('d', geometry.top);
      bottomPath.current?.setAttribute('d', geometry.bottom);
      topEdge.current?.setAttribute('d', geometry.edge);
      bottomEdge.current?.setAttribute('d', geometry.edge);
      fibres.current?.setAttribute('d', geometry.fibres.join(' '));
      source.current.parentElement?.style.setProperty('--ta-seam', `${seam * 100}%`);
      const mainWidth = main.current?.clientWidth ?? paper.width - 128;
      const split = mainWidth / paper.width * 1000;
      const setRect = (element: SVGRectElement | null, x: number, y: number, width: number, height: number) => {
        if (!element) return;
        for (const [key, value] of Object.entries({ x, y, width, height })) element.setAttribute(key, String(value));
      };
      if (kind === 'wrong') {
        const y = seam * 1000 - 19 / paper.height * 1000;
        const height = 39 / paper.height * 1000;
        setRect(bridgePaper.current, 0, y, split, height);
        setRect(bridgeCoupon.current, split, y, 1000 - split, height);
        bridgePerforation.current?.setAttribute('d', `M ${split},${y} v ${height}`);
      } else {
        const left = split - 9 / paper.width * 1000;
        setRect(bridgePaper.current, left, 0, split - left, 1000);
        setRect(bridgeCoupon.current, split, 0, 25 / paper.width * 1000, 1000);
        bridgePerforation.current?.setAttribute('d', `M ${split},0 V 1000`);
        if ((restored || stage.current?.dataset.phase === 'complete') && main.current && coupon.current) {
          const shape = admittedPerforation(1, main.current.clientWidth, coupon.current.clientWidth, source.current.clientHeight);
          stage.current?.querySelector('clipPath[id$="-main"] path')?.setAttribute('d', shape.main);
          stage.current?.querySelector('clipPath[id$="-coupon"] path')?.setAttribute('d', shape.coupon);
          main.current.querySelectorAll('.ta-admitted-fibres path').forEach((edge) => edge.setAttribute('d', shape.mainEdge));
          coupon.current.querySelectorAll('.ta-admitted-fibres path').forEach((edge) => edge.setAttribute('d', shape.couponEdge));
        }
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(source.current);
    return () => observer.disconnect();
  }, [kind, restored]);

  useLayoutEffect(() => {
    if (!run || !stage.current || !source.current || !main.current || !coupon.current || !stamp.current || !top.current || !bottom.current || !bridgeClip.current || !bridge.current) return;
    let active = true;
    stage.current.scrollIntoView({ behavior: 'instant', block: 'center' });
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion = playPaperMotion(kind, {
      stage: stage.current, source: source.current, main: main.current,
      coupon: coupon.current, stamp: stamp.current, top: top.current, bottom: bottom.current,
      bridgeClip: bridgeClip.current, bridge: bridge.current,
    }, run.reducedMotion || preference.matches);
    const finishForPreference = () => { if (preference.matches) motion.finish(); };
    preference.addEventListener('change', finishForPreference);
    motion.finished.then(() => {
      if (active) { setSettled(true); onComplete(kind); }
      preference.removeEventListener('change', finishForPreference);
    });
    return () => {
      active = false;
      preference.removeEventListener('change', finishForPreference);
      motion.cancel();
    };
  }, [kind, onComplete, run]);

  const wrongActive = kind === 'wrong' && (run !== null || restored);
  const correctActive = kind === 'correct' && (run !== null || restored);
  const variables = { '--ta-top-clip': `url(#${id}-top)`, '--ta-bottom-clip': `url(#${id}-bottom)` } as CSSProperties;
  const drawPaper = (slots: PaperSlots) => paper ? paper(slots) : <Paper screening={screening} guess={guess} language={language} {...slots} />;
  return <article className="ta-history-entry" data-kind={kind} data-played={run !== null || restored} data-fresh={run !== null} data-settled={settled} aria-label={`${guess.title} ${t('ticket', 'bileti')}`}>
    <div className="ta-entry-label"><span>{guess.number} / {kind === 'wrong' ? t('TICKET DESTROYED', 'BİLET YIRTILDI') : t('TICKET ADMITTED', 'BİLET GEÇERLİ')}</span><span>{run || restored ? settled ? kind === 'wrong' ? t('TORN · SAVED IN HISTORY', 'YIRTILMIŞ · GEÇMİŞTE SAKLI') : t('ADMITTED · FILM FOUND', 'GİRİŞ ONAYLANDI · FİLM BULUNDU') : t('TEARING IN PROGRESS', 'KÂĞIT YIRTILIYOR') : t('READY TO TEST', 'TEST BEKLİYOR')}</span></div>
    <div ref={stage} data-phase={restored ? 'complete' : undefined} className={`ta-ticket-stage${wrongActive ? ' ta-is-torn' : ''}${correctActive ? ' ta-is-admitted' : ''}`} style={variables}>
      <svg className="ta-definitions" aria-hidden="true" width="0" height="0"><defs><clipPath id={`${id}-top`} clipPathUnits="objectBoundingBox"><path ref={topPath} /></clipPath><clipPath id={`${id}-bottom`} clipPathUnits="objectBoundingBox"><path ref={bottomPath} /></clipPath><clipPath id={`${id}-main`} clipPathUnits="objectBoundingBox"><path d={mainPerforation} /></clipPath><clipPath id={`${id}-coupon`} clipPathUnits="objectBoundingBox"><path d={couponPerforation} /></clipPath><clipPath id={`${id}-bridge`} clipPathUnits="objectBoundingBox"><rect ref={bridgeClip} x="0" y="0" width="1" height="1" /></clipPath></defs></svg>
      <div ref={source} className="ta-source">{drawPaper({ admitted: kind === 'correct' && settled, couponRef: coupon, stampRef: stamp, mainRef: main, guideRef: guide, ...(correctActive ? { mainCut: `${id}-main`, couponCut: `${id}-coupon` } : {}) })}</div>
      <div className="ta-fragments" aria-hidden="true">
        <div className="ta-fragment ta-fragment-top" ref={top}>{drawPaper({ admitted: false })}<svg className="ta-fibre-edge" viewBox="0 0 1 1" preserveAspectRatio="none"><path ref={topEdge} fill="none" stroke="#fff8e8" strokeWidth="1.8" vectorEffect="non-scaling-stroke" /><path ref={fibres} fill="none" stroke="#fff8e8" strokeWidth=".7" vectorEffect="non-scaling-stroke" /></svg></div>
        <div className="ta-fragment ta-fragment-bottom" ref={bottom}>{drawPaper({ admitted: false })}<svg className="ta-fibre-edge" viewBox="0 0 1 1" preserveAspectRatio="none"><path ref={bottomEdge} fill="none" stroke="#c4b491" strokeWidth="1.4" vectorEffect="non-scaling-stroke" /></svg></div>
      </div>
      <svg className="ta-paper-bridge" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><g ref={bridge} clipPath={`url(#${id}-bridge)`}><rect ref={bridgePaper} fill="#f0e8d7" /><rect ref={bridgeCoupon} fill="#e6deca" /><path ref={bridgePerforation} fill="none" stroke="#a4a18a" strokeWidth="1" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" /></g></svg>
      {overlay}
    </div>
    <p className={`ta-entry-status${kind === 'correct' && settled ? ' ta-win-message' : ''}`} role="status">{!run && !restored ? t('One whole ticket. The numbered stub is still attached.', 'Bilet sağlam. Numaralı kontrol kuponu hâlâ bağlı.') : !settled ? t('Hold. Pull. Tear…', 'Tut. Çek. Yırt…') : kind === 'wrong' ? t('Not this film. Your clues stay with you.', 'Bu film değil. İpuçların sende kalıyor.') : t('✓ You’re in. Film found — enjoy the show.', '✓ Giriş onaylandı. Filmi buldun — iyi seyirler.')}</p>
  </article>;
}

