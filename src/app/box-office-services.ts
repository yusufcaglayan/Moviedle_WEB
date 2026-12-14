import data from '../data/movies/catalog/box-office.json';
import { playablePool, type BoxOfficeFilm } from '../games/box-office';

export const boxOfficeFilms: readonly BoxOfficeFilm[] = playablePool(data.films);
