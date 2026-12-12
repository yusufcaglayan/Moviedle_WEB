import { readFile, writeFile, access } from 'node:fs/promises';
import { parseMovie } from '../src/data/movies/movie.ts';
import { isDailyAnswer } from '../src/data/movies/pools.ts';
import { applyRuntimeOverride } from '../src/data/movies/runtime-overrides.ts';
import { extendSchedule } from '../src/games/moviedle/domain/deck-schedule.ts';

const root = new URL('../', import.meta.url);
const read = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const write = async (path, value) => writeFile(new URL(path, root), `${JSON.stringify(value, null, 2)}\n`);
const raw = await read('src/data/movies/catalog/movies.json');
const overrides = (await read('src/data/movies/catalog/runtime-overrides.json')).runtimeMinutes;
const movies = raw.map((entry) => parseMovie(applyRuntimeOverride(entry, overrides)));
const ids = movies.map((movie) => movie.id);
if (new Set(ids).size !== ids.length) throw new Error('Duplicate catalog ID.');
for (const field of ['imdb', 'tmdb']) {
  const values = movies.map((movie) => movie.externalIds?.[field]).filter(Boolean);
  if (new Set(values).size !== values.length) throw new Error(`Duplicate ${field} identity: resolve the source entities before publishing.`);
}
if (movies.some((movie) => movie.releaseYear !== null && (movie.releaseYear < 1888 || movie.releaseYear > 2026))) throw new Error('Invalid publication year.');
// The pool itself is chosen by scripts/build-daily-pool.mjs (most viewed films first).
const MIN_GAP_DAYS = 180;
const byId = new Map(movies.map((movie) => [movie.id, movie]));
const poolFile = await read('src/data/movies/catalog/daily-answer-pool.json');
const pool = poolFile.films.map(({ id }) => byId.get(id));
const poolIds = await read('src/data/movies/catalog/daily-answer-ids.json');
if (pool.some((movie) => !movie || !isDailyAnswer(movie))) throw new Error('Every daily answer must exist in the catalog and have daily-answer metadata.');
if (JSON.stringify(pool.map((movie) => movie.id).sort()) !== JSON.stringify(poolIds)) throw new Error('daily-answer-ids.json is out of date: run scripts/build-daily-pool.mjs.');
if (pool.length <= MIN_GAP_DAYS) throw new Error(`The pool needs more than ${MIN_GAP_DAYS} films.`);
const count = (entries) => Object.fromEntries([...new Set(entries)].sort().map((name) => [name, entries.filter((entry) => entry === name).length]));
const coverage = {};
for (const key of ['id', 'title', 'englishTitle', 'originalTitle', 'castHints', 'releaseYear', 'runtimeMinutes', 'genres', 'directors', 'productionCountries', 'productionStudios', 'imdbRating', 'letterboxdRating']) {
  const filled = movies.filter((movie) => Array.isArray(movie[key]) ? movie[key].length > 0 : movie[key] !== null && movie[key] !== undefined && movie[key] !== '').length;
  coverage[key] = { filled, total: movies.length, percent: Number((filled / movies.length * 100).toFixed(2)) };
}
const identityGroups = new Map();
for (const movie of movies) {
  const key = `${movie.title.normalize('NFKC').toLowerCase()}:${movie.releaseYear}`;
  identityGroups.set(key, [...(identityGroups.get(key) ?? []), movie.id]);
}
const titleYearCollisions = [...identityGroups.entries()].filter(([, values]) => values.length > 1);
const report = {
  catalogCount: movies.length, dailyAnswerCount: pool.length, coverage,
  policy: { latestReleaseYear: 2026, poolSelection: poolFile.measure, runtimeRangeMinutes: [40, 300], dailyRequired: ['releaseYear', 'runtimeMinutes', 'genres', 'directors', 'productionCountries', 'castHints'], ratingsRequired: false, schedule: 'deck: every pool film once per cycle', minimumRepeatGapDays: MIN_GAP_DAYS },
  titleYearCollisions,
  countries: count(movies.flatMap((movie) => movie.productionCountries ?? [])),
  decades: count(movies.map((movie) => `${Math.floor(movie.releaseYear / 10) * 10}s`)),
  genres: count(movies.flatMap((movie) => movie.genres ?? [])),
  popularityBands: count(movies.map((movie) => (movie.popularity?.wikimediaSitelinks ?? 0) >= 100 ? '100+' : (movie.popularity?.wikimediaSitelinks ?? 0) >= 60 ? '60–99' : 'under 60 / legacy')),
  runtimeOverrides: Object.keys(overrides).length,
  dailyCountries: count(pool.flatMap((movie) => movie.productionCountries ?? [])),
  dailyDecades: count(pool.map((movie) => `${Math.floor(movie.releaseYear / 10) * 10}s`)),
  sourceVerification: 'Official Wikidata entity revisions; automated structural and identity checks, not independent editorial verification of every statement.',
};
await write('docs/catalog-quality.json', report);

const manifestPath = 'src/games/moviedle/daily-manifest.json';
const historyPath = 'src/games/moviedle/daily-manifest-history.json';
const manifest = await read(manifestPath);
const end = '2029-12-31';
const addDay = (date, days) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);

// Published days (today included, UTC) are frozen into the history file and never change.
// MOVIEDLE_TODAY=YYYY-MM-DD can pin "today" for a reproducible run.
const today = process.env.MOVIEDLE_TODAY ?? new Date().toISOString().slice(0, 10);
let history = {};
try { await access(new URL(historyPath, root)); history = await read(historyPath); } catch { /* first run */ }
for (const [date, entry] of Object.entries(manifest)) if (date <= today && !history[date]) history[date] = entry;
history = Object.fromEntries(Object.entries(history).sort(([a], [b]) => a.localeCompare(b)));
for (const [date, entry] of Object.entries(history)) {
  if (JSON.stringify(manifest[date]) !== JSON.stringify(entry)) throw new Error(`Published puzzle was changed: ${date}`);
}
await write(historyPath, history);

// Without --replace-future the existing schedule is kept and only extended to the end date.
// With it, every day after today is dealt again from the current pool.
const replaceFuture = process.argv.includes('--replace-future');
const fixed = replaceFuture ? history : manifest;
const fixedDates = Object.keys(fixed).sort();
fixedDates.forEach((date, index) => { if (index > 0 && date !== addDay(fixedDates[index - 1], 1)) throw new Error(`Missing day before ${date}`); });
const firstNew = addDay(fixedDates.at(-1), 1);
const newDays = Math.max(0, Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${firstNew}T00:00:00Z`)) / 86400000) + 1);
const freshFromYear = Number(today.slice(0, 4)) - 1;
const deck = pool.map((movie) => ({ id: movie.id, fresh: movie.releaseYear >= freshFromYear }));
const scheduled = extendSchedule(fixedDates.map((date) => fixed[date].movieId), deck, newDays, { minGapDays: MIN_GAP_DAYS, freshEveryDays: 2, seed: 'moviedle-deck-v1' });
const next = { ...fixed };
scheduled.forEach((movieId, index) => { const date = addDay(firstNew, index); next[date] = { id: `moviedle-${date}`, date, movieId }; });
await write(manifestPath, next);
console.log(JSON.stringify({ catalog: movies.length, dailyAnswers: pool.length, frozenThrough: Object.keys(history).at(-1), regeneratedFrom: newDays ? firstNew : null, dates: [Object.keys(next)[0], Object.keys(next).at(-1)], titleYearCollisions }, null, 2));
