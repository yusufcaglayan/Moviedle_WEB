import { guessableMovies } from '../data/movies/catalog';
import { createLocalMovieRepository } from '../data/movies';
import { buildCategories } from '../games/cinema-grid-xox';
import { hydrateMissingImdbRating } from './rating-services';

export const cinemaGridMovies = guessableMovies;
export const cinemaGridRepository = createLocalMovieRepository(guessableMovies, hydrateMissingImdbRating);
export const cinemaGridCategories = buildCategories(guessableMovies);
