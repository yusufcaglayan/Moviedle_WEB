import rawMovies from './catalog/movies.json';
import { parseMovie } from './movie';
import dailyAnswerIds from './catalog/daily-answer-ids.json';

/** Sadece yerel CC0 snapshot. Çalışma anında dış servise istek yapılmaz. */
export const movieCatalog = rawMovies.map(parseMovie);
export const guessableMovies = movieCatalog;
const dailyIds = new Set(dailyAnswerIds);
export const dailyAnswerPool = movieCatalog.filter((movie) => dailyIds.has(movie.id));
