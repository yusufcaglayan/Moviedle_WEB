import rawMovies from './catalog/movies.json';
import runtimeOverrides from './catalog/runtime-overrides.json';
import { parseMovie } from './movie';
import { applyRuntimeOverride } from './runtime-overrides';
import dailyAnswerIds from './catalog/daily-answer-ids.json';

/** Sadece yerel CC0 snapshot. Çalışma anında dış servise istek yapılmaz. */
export const movieCatalog = rawMovies.map((raw) => parseMovie(applyRuntimeOverride(raw, runtimeOverrides.runtimeMinutes)));
export const guessableMovies = movieCatalog;
const dailyIds = new Set(dailyAnswerIds);
export const dailyAnswerPool = movieCatalog.filter((movie) => dailyIds.has(movie.id));
