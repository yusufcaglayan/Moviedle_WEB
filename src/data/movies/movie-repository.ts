import type { Movie } from './movie';

/** Sağlayıcıdan ve React'ten bağımsız asenkron veri sözleşmesi. */
export interface MovieRepository {
  findById(id: Movie['id']): Promise<Movie | null>;
  searchByTitle(query: string): Promise<readonly Movie[]>;
}
