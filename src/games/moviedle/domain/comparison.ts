import type { Movie } from '../../../data/movies/movie';

export type ComparisonStatus = 'correct' | 'partial' | 'incorrect' | 'unknown';
export interface Comparison {
  readonly status: ComparisonStatus;
  /** Ok gizli filmin değerine gitmek için izlenecek yönü gösterir. */
  readonly direction?: 'up' | 'down';
}
export type NumericField = 'releaseYear' | 'imdbRating' | 'letterboxdRating' | 'runtimeMinutes';
export type SetField = 'genres' | 'directors' | 'originalLanguages' | 'productionStudios';
export type ComparedField = NumericField | SetField;
export type MovieComparison = Record<ComparedField, Comparison>;

export function compareNumber(guess: number | null, target: number | null): Comparison {
  if (guess === null || target === null || !Number.isFinite(guess) || !Number.isFinite(target)) return { status: 'unknown' };
  if (guess === target) return { status: 'correct' };
  return { status: 'incorrect', direction: target > guess ? 'up' : 'down' };
}

export function compareSet(guess: readonly string[] | null, target: readonly string[] | null, partial = false): Comparison {
  if (!guess?.length || !target?.length) return { status: 'unknown' };
  const left = new Set(guess);
  const right = new Set(target);
  const common = [...left].some((value) => right.has(value));
  const exact = left.size === right.size && [...left].every((value) => right.has(value));
  return { status: partial ? exact ? 'correct' : common ? 'partial' : 'incorrect' : common ? 'correct' : 'incorrect' };
}

export function compareMovies(guess: Movie, target: Movie): MovieComparison {
  return {
    releaseYear: compareNumber(guess.releaseYear, target.releaseYear),
    imdbRating: compareNumber(guess.imdbRating, target.imdbRating),
    letterboxdRating: compareNumber(guess.letterboxdRating, target.letterboxdRating),
    runtimeMinutes: compareNumber(guess.runtimeMinutes, target.runtimeMinutes),
    genres: compareSet(guess.genres, target.genres, true),
    directors: compareSet(guess.directors, target.directors),
    // Spoken language, not production country: co-producers are trivia nobody knows.
    originalLanguages: compareSet(guess.originalLanguages ?? null, target.originalLanguages ?? null),
    productionStudios: compareSet(guess.productionStudios, target.productionStudios),
  };
}

export function formatNumber(field: NumericField, value: number | null): string {
  if (value === null) return 'Veri yok';
  if (field === 'imdbRating') return `${value.toFixed(1)}/10`;
  if (field === 'letterboxdRating') return `${value.toFixed(1)}/5`;
  if (field === 'runtimeMinutes') return `${value} dk`;
  return String(value);
}
