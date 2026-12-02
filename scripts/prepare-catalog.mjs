import { readFile, writeFile, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { parseMovie } from '../src/data/movies/movie.ts';
import { isDailyAnswer } from '../src/data/movies/pools.ts';

const root = new URL('../', import.meta.url);
const read = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const write = async (path, value) => writeFile(new URL(path, root), `${JSON.stringify(value, null, 2)}\n`);
const raw = await read('src/data/movies/catalog/movies.json');
const movies = raw.map(parseMovie);
const ids = movies.map((movie) => movie.id);
if (new Set(ids).size !== ids.length) throw new Error('Duplicate catalog ID.');
for (const field of ['imdb', 'tmdb']) {
  const values = movies.map((movie) => movie.externalIds?.[field]).filter(Boolean);
  if (new Set(values).size !== values.length) throw new Error(`Duplicate ${field} identity: resolve the source entities before publishing.`);
}
if (movies.some((movie) => movie.releaseYear !== null && (movie.releaseYear < 1888 || movie.releaseYear > 2026))) throw new Error('Invalid publication year.');
const pool = movies.filter((movie) => isDailyAnswer(movie));
if (pool.length < 181) throw new Error('Not enough qualified answers for a 180-day no-repeat window.');
await write('src/data/movies/catalog/daily-answer-ids.json', pool.map((movie) => movie.id).sort());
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
  policy: { latestReleaseYear: 2026, minimumDailySitelinks: 60, runtimeRangeMinutes: [40, 300], dailyRequired: ['releaseYear', 'runtimeMinutes', 'genres', 'directors', 'productionCountries', 'productionStudios'], ratingsRequired: false, repeatWindowDays: 180 },
  titleYearCollisions,
  countries: count(movies.flatMap((movie) => movie.productionCountries ?? [])),
  decades: count(movies.map((movie) => `${Math.floor(movie.releaseYear / 10) * 10}s`)),
  genres: count(movies.flatMap((movie) => movie.genres ?? [])),
  popularityBands: count(movies.map((movie) => (movie.popularity?.wikimediaSitelinks ?? 0) >= 100 ? '100+' : (movie.popularity?.wikimediaSitelinks ?? 0) >= 60 ? '60–99' : 'under 60 / legacy')),
  dailyCountries: count(pool.flatMap((movie) => movie.productionCountries ?? [])),
  dailyDecades: count(pool.map((movie) => `${Math.floor(movie.releaseYear / 10) * 10}s`)),
  sourceVerification: 'Official Wikidata entity revisions; automated structural and identity checks, not independent editorial verification of every statement.',
};
await write('docs/catalog-quality.json', report);

const manifestPath = 'src/games/moviedle/daily-manifest.json';
const historyPath = 'src/games/moviedle/daily-manifest-history.json';
const manifest = await read(manifestPath);
const cutover = '2026-11-05'; // Published days, including today, are immutable.
try { await access(new URL(historyPath, root)); }
catch { await write(historyPath, Object.fromEntries(Object.entries(manifest).filter(([date]) => date <= cutover))); }
const history = await read(historyPath);
for (const [date, entry] of Object.entries(history)) {
  if (JSON.stringify(manifest[date]) !== JSON.stringify(entry)) throw new Error(`Published puzzle was changed: ${date}`);
}
const replaceFuture = process.argv.includes('--replace-future');
const next = replaceFuture ? { ...history } : { ...manifest };
const byId = new Map(movies.map((movie) => [movie.id, movie]));
const lastDate = Object.keys(next).sort().at(-1);
const end = '2029-12-31';
for (let time = Date.parse(`${lastDate}T00:00:00Z`) + 86400000; time <= Date.parse(`${end}T00:00:00Z`); time += 86400000) {
  const date = new Date(time).toISOString().slice(0, 10);
  const recent = Object.values(next).slice(-180);
  const excluded = new Set(recent.map((puzzle) => puzzle.movieId));
  const lastFortnight = recent.slice(-14).map((puzzle) => byId.get(puzzle.movieId)).filter(Boolean);
  const ranked = pool.filter((movie) => !excluded.has(movie.id)).map((movie) => {
    const countryOverlap = lastFortnight.filter((prior) => prior.productionCountries?.some((country) => movie.productionCountries.includes(country))).length;
    const decadeOverlap = lastFortnight.filter((prior) => Math.floor(prior.releaseYear / 10) === Math.floor(movie.releaseYear / 10)).length;
    const genreOverlap = lastFortnight.slice(-3).filter((prior) => prior.genres?.some((genre) => movie.genres.includes(genre))).length;
    const tie = createHash('sha256').update(`${date}:${movie.id}`).digest('hex');
    return { movie, score: countryOverlap + decadeOverlap * 2 + genreOverlap, tie };
  }).sort((a, b) => a.score - b.score || a.tie.localeCompare(b.tie));
  const selected = ranked[0];
  if (!selected) throw new Error(`No qualified answer for ${date}`);
  next[date] = { id: `moviedle-${date}`, date, movieId: selected.movie.id };
}
await write(manifestPath, next);
console.log(JSON.stringify({ catalog: movies.length, dailyAnswers: pool.length, dates: [Object.keys(next)[0], Object.keys(next).at(-1)], titleYearCollisions, coverage }, null, 2));
