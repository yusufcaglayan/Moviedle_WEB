import { useId, useState, type CSSProperties } from 'react';
import { translator, type TicketLanguage } from '../../../shared/ui/movie-ticket/language';

/** A small "i" over the ticket stub; hovering or focusing it explains how to read the ticket. */
export function TicketInfo({ language }: { language: TicketLanguage }) {
  const t = translator(language);
  const id = useId();
  // The card never covers the clues: it opens into the empty space right of the ticket,
  // or above the whole ticket when there is no room beside it.
  const [side, setSide] = useState<'right' | 'top' | null>(null);
  const [offset, setOffset] = useState(0);
  const [gap, setGap] = useState(16);
  const place = (event: { currentTarget: HTMLElement }) => {
    const box = event.currentTarget.getBoundingClientRect();
    const tip = event.currentTarget.querySelector<HTMLElement>('.md-info-tip');
    const ticket = event.currentTarget.closest('.ta-ticket-stage')?.getBoundingClientRect();
    const header = document.querySelector('.game-header')?.getBoundingClientRect().bottom ?? 0;
    const edge = Math.max(box.right, ticket?.right ?? box.right);
    const room = window.innerWidth - edge - 36;
    if (room >= 260) { setOffset(Math.min(380, room)); setGap(Math.round(edge - box.right + 16)); setSide('right'); return; }
    if (ticket && tip && ticket.top - tip.offsetHeight - 14 >= Math.max(0, header) + 8) {
      setOffset(Math.round(box.top - ticket.top));
      setSide('top');
      return;
    }
    setSide(null);
  };
  return <span className={`md-info${side ? ` is-${side}` : ''}`} style={side === 'top' ? { '--md-tip-lift': `${offset}px` } as CSSProperties : side === 'right' ? { '--md-tip-width': `${offset}px`, '--md-tip-gap': `${gap}px` } as CSSProperties : undefined} onPointerEnter={place} onFocus={place}>
    <button type="button" className="md-info-dot" aria-label={t('How to read this ticket', 'Bilet nasıl okunur?')} aria-describedby={`${id}-tip`}>i</button>
    <span className="md-info-tip" role="tooltip" id={`${id}-tip`}>
      <strong>{t('Reading your ticket', 'Bilet nasıl okunur?')}</strong>
      <span className="md-info-keys">
        <span><b className="md-key md-key-match" aria-hidden="true">✓</b>{t('Match', 'Eşleşme')}</span>
        <span><b className="md-key md-key-partial" aria-hidden="true">≈</b>{t('Partial genre match', 'Kısmi tür eşleşmesi')}</span>
        <span><b className="md-key md-key-miss" aria-hidden="true">✕</b>{t('Mismatch', 'Uyuşmazlık')}</span>
        <span><b className="md-key md-key-unknown" aria-hidden="true">?</b>{t('Insufficient data', 'Veri eksik')}</span>
        <span><b className="md-key md-key-arrow" aria-hidden="true">▲▼</b>{t('Arrows point towards the hidden value', 'Oklar gizli filmin değerine yönelir')}</span>
        <span><b className="md-key md-key-score" aria-hidden="true">3/8</b>{t('How many clues match the hidden film', 'Gizli filmle eşleşen ipucu sayısı')}</span>
      </span>
      <small>{t('Up to 3 genres and 2 studios are printed. Comparisons use the complete sets.', 'Biletlerde en fazla 3 tür ve 2 stüdyo gösterilir. Karşılaştırma tam kümelerle yapılır.')}</small>
      <small>{t('IMDb & Letterboxd ratings are loaded only when a film is guessed; unavailable values remain unknown.', 'IMDb ve Letterboxd puanları yalnızca film tahmin edildiğinde yüklenir; eksik değerler veri yok olarak kalır.')}</small>
    </span>
  </span>;
}
