import type { Movie } from './movie';
import type { MovieRepository } from './movie-repository';

export function normalizeTitle(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase('en-US').normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/ı/g, 'i').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function createLocalMovieRepository(movies: readonly Movie[]): MovieRepository {
  const byId = new Map(movies.map((movie) => [movie.id, movie]));
  if (byId.size !== movies.length) throw new Error('Film ID değerleri benzersiz olmalı.');
  return {
    findById: (id) => Promise.resolve(byId.get(id.trim().replace(/^q(?=\d+$)/, 'Q')) ?? null),
    searchByTitle: (query) => {
      const normalized = normalizeTitle(query);
      return Promise.resolve(normalized ? movies.filter((movie) => [movie.title, ...(movie.aliases ?? [])].some((name) => normalizeTitle(name).includes(normalized)))
        .sort((a, b) => (b.popularity?.wikimediaSitelinks ?? 0) - (a.popularity?.wikimediaSitelinks ?? 0)
          || (b.imdbRating ?? -1) - (a.imdbRating ?? -1)
          || (b.letterboxdRating ?? -1) - (a.letterboxdRating ?? -1)
          || a.title.localeCompare(b.title, 'en') || a.id.localeCompare(b.id)) : []);
    },
  };
}
