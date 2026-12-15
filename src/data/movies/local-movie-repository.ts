import type { Movie } from './movie';
import type { MovieRepository } from './movie-repository';

export type MissingRatingHydrator = (movie: Movie) => Promise<Movie | null>;

export function normalizeTitle(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase('en-US').normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/ı/g, 'i').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function createLocalMovieRepository(movies: readonly Movie[], hydrateMissingRating?: MissingRatingHydrator): MovieRepository {
  let entries = [...movies];
  const byId = new Map(entries.map((movie) => [movie.id, movie]));
  if (byId.size !== entries.length) throw new Error('Film ID değerleri benzersiz olmalı.');
  return {
    findById: async (id) => {
      const movie = byId.get(id.trim().replace(/^q(?=\d+$)/, 'Q')) ?? null;
      if (!movie || movie.imdbRating !== null || !movie.externalIds?.imdb || !hydrateMissingRating) return movie;
      const hydrated = await hydrateMissingRating(movie);
      if (!hydrated) return movie;
      entries = entries.map((entry) => entry.id === hydrated.id ? hydrated : entry);
      byId.set(hydrated.id, hydrated);
      return hydrated;
    },
    searchByTitle: async (query) => {
      const normalized = normalizeTitle(query);
      if (!normalized) return [];
      const matches = entries.filter((movie) => [movie.title, ...(movie.aliases ?? [])].some((name) => normalizeTitle(name).includes(normalized)))
        .sort((a, b) => (b.popularity?.wikimediaSitelinks ?? 0) - (a.popularity?.wikimediaSitelinks ?? 0)
          || (b.imdbRating ?? -1) - (a.imdbRating ?? -1)
          || (b.letterboxdRating ?? -1) - (a.letterboxdRating ?? -1)
          || a.title.localeCompare(b.title, 'en') || a.id.localeCompare(b.id));
      if (!hydrateMissingRating) return matches;
      const candidates = matches.filter((movie) => movie.imdbRating === null && movie.externalIds?.imdb).slice(0, 15);
      if (!candidates.length) return matches;
      const hydrated = await Promise.all(candidates.map(async (movie) => await hydrateMissingRating(movie) ?? movie));
      const hydratedById = new Map(hydrated.map((movie) => [movie.id, movie]));
      entries = entries.map((movie) => hydratedById.get(movie.id) ?? movie);
      for (const movie of hydrated) byId.set(movie.id, movie);
      return entries.filter((movie) => [movie.title, ...(movie.aliases ?? [])].some((name) => normalizeTitle(name).includes(normalized)))
        .sort((a, b) => (b.popularity?.wikimediaSitelinks ?? 0) - (a.popularity?.wikimediaSitelinks ?? 0)
          || (b.imdbRating ?? -1) - (a.imdbRating ?? -1)
          || (b.letterboxdRating ?? -1) - (a.letterboxdRating ?? -1)
          || a.title.localeCompare(b.title, 'en') || a.id.localeCompare(b.id));
    },
  };
}
