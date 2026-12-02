import type { MovieRepository } from './movie-repository';

/** Geçici boş adaptör: ağ isteği, film verisi veya kalıcı depolama içermez. */
export function createEmptyMovieRepository(): MovieRepository {
  return {
    findById: () => Promise.resolve(null),
    searchByTitle: () => Promise.resolve([]),
  };
}
