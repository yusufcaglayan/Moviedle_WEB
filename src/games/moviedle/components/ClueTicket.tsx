import { useId, type ReactNode } from 'react';
import { AnimatedMovieTicket, CouponFibres, MainFibres, type PaperSlots, type TicketFeature, type TicketGuess } from '../../../shared/ui/movie-ticket/AnimatedMovieTicket';
import { translator, type TicketLanguage } from '../../../shared/ui/movie-ticket/language';
import './clue-ticket.css';

export type TicketKind = 'wrong' | 'correct';
export type TicketVariant = 'full' | 'compact' | 'strip';
export interface TicketRun { readonly id: number; readonly reducedMotion: boolean }

/** Older tickets print only these five clues; the full ticket prints all eight. */
const COMPACT_KEYS = ['releaseYear', 'runtimeMinutes', 'genres', 'directors', 'originalLanguages'];

function clueMark(feature: TicketFeature): string {
  if (feature.direction === 'up') return '▲';
  if (feature.direction === 'down') return '▼';
  return feature.status === 'match' ? '✓' : feature.status === 'partial' ? '≈' : feature.status === 'unknown' ? '?' : '✕';
}

function verdict(feature: TicketFeature, t: ReturnType<typeof translator>): string {
  if (feature.status === 'match') return t('Correct', 'Doğru');
  if (feature.status === 'partial') return t('Partial', 'Kısmen');
  if (feature.status === 'unknown') return t('No data', 'Veri yok');
  if (feature.direction) {
    const up = feature.direction === 'up';
    if (feature.key === 'releaseYear') return up ? t('Later', 'Daha yeni') : t('Earlier', 'Daha eski');
    if (feature.key === 'runtimeMinutes') return up ? t('Longer', 'Daha uzun') : t('Shorter', 'Daha kısa');
    return up ? t('Higher', 'Daha yüksek') : t('Lower', 'Daha düşük');
  }
  return t('Wrong', 'Yanlış');
}

function markLabel(feature: TicketFeature, t: ReturnType<typeof translator>): string {
  if (feature.direction) return feature.direction === 'up' ? t('Hidden value is higher', 'Gizli değer daha yüksek') : t('Hidden value is lower', 'Gizli değer daha düşük');
  return feature.status === 'match' ? t('Match', 'Eşleşiyor') : feature.status === 'partial' ? t('Partial match', 'Kısmi eşleşme')
    : feature.status === 'unknown' ? t('Insufficient data', 'Veri eksik') : t('Mismatch', 'Eşleşmiyor');
}

/** The found film's seal: a round rubber stamp with its text running around the rim. */
function Seal({ language }: { language: TicketLanguage }) {
  const t = translator(language);
  const id = `ct-seal-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return <svg viewBox="0 0 120 120" aria-hidden="true">
    <defs><path id={id} d="M60 60m-43 0a43 43 0 1 1 86 0a43 43 0 1 1 -86 0" /></defs>
    <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="3" />
    <circle cx="60" cy="60" r="33" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 3" />
    <text fontSize="11" fontWeight="700" letterSpacing="2.4" fill="currentColor"><textPath href={`#${id}`}>{t('GUESSIT CINEMA CLUB · FILM FOUND · ', 'GUESSIT SİNEMA KULÜBÜ · FİLM BULUNDU · ')}</textPath></text>
    <text x="60" y="61" textAnchor="middle" fontSize="23" fontWeight="700" fill="currentColor">100%</text>
    <text x="60" y="76" textAnchor="middle" fontSize="10" fontWeight="700" letterSpacing="1.5" fill="currentColor">{t('MATCH', 'EŞLEŞME')}</text>
  </svg>;
}

function Cells({ features, full, t }: { features: readonly TicketFeature[]; full: boolean; t: ReturnType<typeof translator> }) {
  return <dl className="ct-grid">{features.map((feature) => <div key={feature.key} className={`ct-cell ct-${feature.status}${feature.direction ? ' ct-arrow' : ''}`}>
    <dt>{feature.label}</dt>
    <dd><span className="ct-value">{feature.value}</span><span className="ct-mark" role="img" aria-label={markLabel(feature, t)}>{clueMark(feature)}</span></dd>
    {full && <dd className="ct-chip">{verdict(feature, t)}</dd>}
  </div>)}</dl>;
}

/**
 * The printed paper of a Moviedle guess: the film and its clues on the left, a
 * numbered stub on the right. `full` prints every clue with a verdict chip,
 * `compact` one row of the main clues (older tickets), `strip` only the heading.
 * The slots come from AnimatedMovieTicket, which tears it (wrong guess) or tears
 * off its stub (film found).
 */
function CluePaper({ kind, guess, language, screening, variant, slots }: {
  kind: TicketKind; guess: TicketGuess; language: TicketLanguage; screening: string; variant: TicketVariant; slots: PaperSlots;
}) {
  const t = translator(language);
  const { mainRef, couponRef, stampRef, guideRef, mainCut, couponCut } = slots;
  const matches = guess.features.filter((feature) => feature.status === 'match').length;
  const close = guess.features.some((feature) => feature.status === 'match' || feature.status === 'partial');
  const state = kind === 'correct' ? 'found' : close ? 'partial' : 'incorrect';
  const compact = guess.features.filter((feature) => COMPACT_KEYS.includes(feature.key));
  const guide = <div ref={guideRef} className="ct-tear-guide" />;
  const pill = state === 'found' ? t('Admitted', 'Geçerli') : state === 'partial' ? t('Partial', 'Kısmi') : t('Incorrect', 'Yanlış');
  return <div className={`ct ct-${variant} ct-${state}`}>
    <div className="ct-paper">
      <div className="ct-main" ref={mainRef} style={mainCut ? { clipPath: `url(#${mainCut})` } : undefined}>
        {mainCut && <MainFibres />}
        <header className="ct-head">
          <span className="ct-number">{guess.number}<i aria-hidden="true"> · </i></span>
          <h3>{guess.title}</h3>
          <span className="ct-score" aria-label={t(`${matches} of ${guess.features.length} clues match`, `${guess.features.length} ipucundan ${matches} tanesi eşleşiyor`)}>{matches}/{guess.features.length}</span>
        </header>
        {variant === 'full' ? <>
          <Cells features={guess.features.slice(0, 4)} full t={t} />
          {guide}
          <Cells features={guess.features.slice(4)} full t={t} />
          <p className="ct-foot"><span>GUESSIT CINEMA CLUB</span><span>{t('Daily screening', 'Günlük gösterim')} · {screening}</span><span>{t('Guess', 'Tahmin')} {guess.number}</span></p>
        </> : variant === 'compact' ? <>{guide}<Cells features={compact} full={false} t={t} /></> : guide}
        {kind === 'wrong'
          ? <div ref={stampRef} className="ct-stamp" aria-hidden="true">{t('Incorrect', 'Yanlış')}</div>
          : <div ref={stampRef} className="ct-stamp ct-seal"><Seal language={language} /></div>}
      </div>
      <aside className="ct-stub" ref={couponRef} style={couponCut ? { clipPath: `url(#${couponCut})` } : undefined} aria-label={`${t('Control stub', 'Kontrol kuponu')} ${guess.number}`}>
        {couponCut && <CouponFibres />}
        <span className="ct-win-glint ta-win-glint" aria-hidden="true"><i /></span>
        <strong className="ct-stub-number">{guess.number}</strong>
        {variant !== 'strip' && <span className="ct-admit">ADMIT ONE</span>}
        <span className="ct-pill">{pill}</span>
      </aside>
    </div>
  </div>;
}

/** A Moviedle guess ticket with the approved paper motions: a wrong guess rips across, the found film's stub tears off. */
export function ClueTicket({ kind, guess, language, screening, variant = 'full', run = null, restored = false, onComplete, overlay }: {
  kind: TicketKind; guess: TicketGuess; language: TicketLanguage; screening: string; variant?: TicketVariant;
  run?: TicketRun | null; restored?: boolean; onComplete: (kind: TicketKind) => void; overlay?: ReactNode;
}) {
  return <div className={`ct-entry ct-entry-${variant}`}>
    <AnimatedMovieTicket kind={kind} run={run} restored={restored} onComplete={onComplete} language={language} guess={guess} screening={screening} overlay={overlay}
      paper={(slots) => <CluePaper kind={kind} guess={guess} language={language} screening={screening} variant={variant} slots={slots} />} />
  </div>;
}
