import type { Movie } from '../../../data/movies';
import { compareMovies, formatNumber, type ComparedField, type NumericField } from '../domain/comparison';

const fields: readonly { key: ComparedField; label: string }[] = [
  { key: 'releaseYear', label: 'Yıl' },
  { key: 'imdbRating', label: 'IMDb' },
  { key: 'letterboxdRating', label: 'Letterboxd' },
  { key: 'runtimeMinutes', label: 'Süre' },
  { key: 'genres', label: 'Tür' },
  { key: 'directors', label: 'Yönetmen' },
  { key: 'originalLanguages', label: 'Dil' },
  { key: 'productionStudios', label: 'Yapım stüdyosu' },
];
const descriptions = { correct: 'Eşleşiyor', partial: 'Kısmi eşleşme', incorrect: 'Eşleşmiyor', unknown: 'Karşılaştırma için veri eksik' };

export function GuessComparison({ guess, target, number }: { guess: Movie; target: Movie; number: number }) {
  const comparison = compareMovies(guess, target);
  return (
    <li className="guess-card">
      <h3>{number}. tahmin: {guess.title} {guess.id === target.id ? '— Doğru film' : ''}</h3>
      <dl className="comparison-grid">
        {fields.map(({ key, label }) => {
          const result = comparison[key];
          const value = key === 'originalLanguages' ? guess.originalLanguages ?? null : guess[key];
          const text = Array.isArray(value) ? value.length ? value.join(', ') : 'Veri yok'
            : formatNumber(key as NumericField, value as number | null);
          return (
            <div key={key} className={`comparison-cell ${result.status}`}>
              <dt>{label}</dt>
              <dd>
                <span>{text}</span>
                {result.direction && <span aria-hidden="true"> {result.direction === 'up' ? '↑' : '↓'}</span>}
                <small>{descriptions[result.status]}{result.direction ? `; gizli filmin değeri daha ${result.direction === 'up' ? 'yüksek' : 'düşük'}` : ''}</small>
              </dd>
            </div>
          );
        })}
      </dl>
    </li>
  );
}
