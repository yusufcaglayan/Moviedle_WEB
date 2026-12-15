import type { Movie } from './movie';

/**
 * Metadata a film needs before it can be a daily answer. Popularity is decided by the
 * reviewed answer pool (catalog/daily-answer-pool.json), not here. Studio is optional:
 * the comparison shows "unknown" when it is missing. Ratings are optional until a
 * licensed provider is enabled.
 */
export function isDailyAnswer(movie: Movie, latestReleaseYear = 2026): boolean {
  return movie.releaseYear !== null && movie.releaseYear >= 1888 && movie.releaseYear <= latestReleaseYear
    && movie.runtimeMinutes !== null && movie.runtimeMinutes >= 40 && movie.runtimeMinutes <= 300
    && [movie.genres, movie.directors, movie.productionCountries, movie.castHints].every((values) => values !== null && values !== undefined && values.length > 0);
}
