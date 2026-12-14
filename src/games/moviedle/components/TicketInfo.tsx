import { useId } from 'react';
import { translator, type TicketLanguage } from '../../../shared/ui/movie-ticket/language';

/** A small "i" over the ticket stub; hovering or focusing it explains how to read the ticket. */
export function TicketInfo({ language }: { language: TicketLanguage }) {
  const t = translator(language);
  const id = useId();
  return <span className="md-info">
    <button type="button" className="md-info-dot" aria-label={t('How to read this ticket', 'Bilet nasıl okunur?')} aria-describedby={`${id}-tip`}>i</button>
    <span className="md-info-tip" role="tooltip" id={`${id}-tip`}>
      <strong>{t('Reading your ticket', 'Bilet nasıl okunur?')}</strong>
      <span className="md-info-keys">
        <span><b className="md-key md-key-match" aria-hidden="true">✓</b>{t('Match', 'Eşleşme')}</span>
        <span><b className="md-key md-key-partial" aria-hidden="true">≈</b>{t('Partial genre match', 'Kısmi tür eşleşmesi')}</span>
        <span><b className="md-key md-key-miss" aria-hidden="true">×</b>{t('Mismatch', 'Uyuşmazlık')}</span>
        <span><b className="md-key md-key-unknown" aria-hidden="true">?</b>{t('Insufficient data', 'Veri eksik')}</span>
        <span><b className="md-key md-key-arrow" aria-hidden="true">↑↓</b>{t('Arrows point towards the hidden value', 'Oklar gizli filmin değerine yönelir')}</span>
      </span>
      <small>{t('Up to 3 genres and 2 studios are printed. Comparisons use the complete sets.', 'Biletlerde en fazla 3 tür ve 2 stüdyo gösterilir. Karşılaştırma tam kümelerle yapılır.')}</small>
      <small>{t('IMDb & Letterboxd: licensed ratings are not available yet, so these clues show as unavailable.', 'IMDb ve Letterboxd: henüz lisanslı puan kaynağı yok, bu ipuçları veri eksik görünür.')}</small>
    </span>
  </span>;
}
