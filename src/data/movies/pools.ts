import type { Movie } from './movie';

/** Ratings are optional until a licensed provider is enabled. */
export function isDailyAnswer(movie: Movie, latestReleaseYear = 2026): boolean {
  return movie.releaseYear !== null && movie.releaseYear >= 1888 && movie.releaseYear <= latestReleaseYear
    && movie.runtimeMinutes !== null && movie.runtimeMinutes >= 40 && movie.runtimeMinutes <= 300
    && [movie.genres, movie.directors, movie.productionCountries, movie.productionStudios].every((values) => values !== null && values.length > 0)
    && (movie.popularity?.wikimediaSitelinks ?? 0) >= 60;
}
