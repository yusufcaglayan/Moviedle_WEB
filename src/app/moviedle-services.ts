import { guessableMovies } from '../data/movies/catalog';
import { createLocalMovieRepository } from '../data/movies';
import dailyManifest from '../games/moviedle/daily-manifest.json';
import type { DailyManifest } from '../games/moviedle/domain/daily';

export const movieRepository = createLocalMovieRepository(guessableMovies);
export const moviedleManifest: DailyManifest = dailyManifest;
