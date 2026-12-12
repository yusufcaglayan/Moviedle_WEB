import { guessableMovies } from '../data/movies/catalog';
import { createLocalMovieRepository } from '../data/movies';
import { buildCategories } from '../games/cinema-grid-xox';

export const cinemaGridMovies = guessableMovies;
export const cinemaGridRepository = createLocalMovieRepository(guessableMovies);
export const cinemaGridCategories = buildCategories(guessableMovies);
