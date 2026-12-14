import type { Movie } from '../../../data/movies';
import type { TicketFeature, TicketGuess } from '../../../shared/ui/movie-ticket/AnimatedMovieTicket';
import { translator, type TicketLanguage } from '../../../shared/ui/movie-ticket/language';
import { languageName } from '../../../data/movies/languages';
import { compareMovies, formatNumber, type ComparedField, type NumericField } from '../domain/comparison';

export function movieTicketData(guess: Movie, target: Movie, number: number, language: TicketLanguage): TicketGuess {
  const t = translator(language);
  const comparison = compareMovies(guess, target);
  const fields: readonly [ComparedField, string][] = [
    ['releaseYear', t('Year', 'Yıl')], ['imdbRating', 'IMDb'], ['letterboxdRating', 'Letterboxd'],
    ['runtimeMinutes', t('Runtime', 'Süre')], ['genres', t('Genres', 'Tür')], ['directors', t('Director', 'Yönetmen')],
    ['originalLanguages', t('Language', 'Dil')], ['productionStudios', t('Studios', 'Stüdyolar')],
  ];
  const status = { correct: 'match', incorrect: 'miss', partial: 'partial', unknown: 'unknown' } as const;
  return {
    id: guess.id, title: guess.title, number: String(number).padStart(2, '0'),
    features: fields.map(([key, label]): TicketFeature => {
      const result = comparison[key];
      const value = key === 'originalLanguages' ? guess.originalLanguages?.map((name) => languageName(name, language)) ?? null : guess[key];
      const limit = key === 'genres' ? 3 : key === 'productionStudios' ? 2 : Infinity;
      const values = Array.isArray(value) ? value as readonly string[] : [];
      const variants = guess.runtimeVariants ?? [];
      const text = key === 'runtimeMinutes' && value === null && variants.length > 1 ? `${Math.min(...variants)}–${Math.max(...variants)} ${t('min (versions)', 'dk (sürümler)')}`
        : value === null || (Array.isArray(value) && value.length === 0) ? t('Unavailable', 'Veri yok')
        : typeof value === 'number' ? formatNumber(key as NumericField, value).replace(' dk', t(' min', ' dk'))
          : values.slice(0, limit).join(' · ') + (values.length > limit ? ` (+${values.length - limit})` : '');
      return { key, label, value: text, status: status[result.status], ...(result.direction ? { direction: result.direction } : {}) };
    }),
  };
}
