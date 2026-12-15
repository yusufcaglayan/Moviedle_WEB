import type { TicketGuess } from '../../../shared/ui/movie-ticket/AnimatedMovieTicket';
import { translator, type TicketLanguage } from '../../../shared/ui/movie-ticket/language';

/**
 * Phones: a compact copy of the newest ticket's clues inside the docked guess box,
 * so they stay readable above the on-screen keyboard while typing the next guess.
 */
export function ClueStrip({ ticket, language }: { ticket: TicketGuess; language: TicketLanguage }) {
  const t = translator(language);
  // Rating clues with no data say nothing yet; leave them out to save room.
  const features = ticket.features.filter((feature) => feature.status !== 'unknown' || (feature.key !== 'imdbRating' && feature.key !== 'letterboxdRating'));
  const mark = (feature: TicketGuess['features'][number]) => feature.direction === 'up' ? '↑' : feature.direction === 'down' ? '↓'
    : feature.status === 'match' ? '✓' : feature.status === 'partial' ? '≈' : feature.status === 'unknown' ? '?' : '×';
  return <div className="md-clues" aria-label={t(`Clues from ticket ${ticket.number}`, `${ticket.number} numaralı biletin ipuçları`)}>
    <p className="md-clues-title"><span>{t('Last ticket', 'Son bilet')} · {ticket.number}</span><b>{ticket.title}</b></p>
    <ul>
      {features.map((feature) => <li key={feature.key} className={`md-clue md-clue-${feature.status}`}>
        <small>{feature.label}</small><span>{feature.value}</span><i aria-hidden="true">{mark(feature)}</i>
      </li>)}
    </ul>
  </div>;
}
