/** SENTETİK TEST VERİSİ. Puanlar gerçek filmlere ait değildir; uygulamaya dahil edilmez. */
import { imdbRating, letterboxdRating, type Movie } from '../../data/movies/movie';
import type { DailyPuzzle } from './domain/daily';

export const syntheticMovie: Movie = {
  id: 'test-a', title: 'TEST ONLY: Synthetic A', releaseYear: 2000,
  imdbRating: imdbRating(8.2), letterboxdRating: letterboxdRating(4.1),
  runtimeMinutes: 148, genres: ['Drama', 'Mystery'],
  directors: ['Director A', 'Director B'], productionCountries: ['Country A', 'Country B'], originalLanguages: ['Language A', 'Language B'],
  productionStudios: ['Studio A', 'Studio B'],
};
export const syntheticOther: Movie = { ...syntheticMovie, id: 'test-b', title: 'TEST ONLY: Synthetic B', releaseYear: 1990 };
export const syntheticPuzzle: DailyPuzzle = { id: 'test-puzzle-1', date: '2026-11-05', movieId: syntheticMovie.id };
