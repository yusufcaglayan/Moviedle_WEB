// Fills missing IMDb ratings from OMDb, best-known films first.
// Usage: node scripts/add-imdb-ratings.mjs [max requests, default 950]
// The free OMDb key allows 1000 requests a day, so run it once a day until nothing is
// left. Films that already have a rating are skipped; a stopped run keeps its progress.
import { readFile, rename, rm, writeFile } from 'node:fs/promises';

const catalogUrl = new URL('../src/data/movies/catalog/movies.json', import.meta.url);
// The dev server (vite.config.ts) parks its own unsaved ratings here.
const devServerTempUrl = new URL('../src/data/movies/catalog/movies.json.tmp', import.meta.url);
const outputUrl = new URL('../src/data/movies/catalog/movies.json.ratings', import.meta.url);

const limit = Number(process.argv[2] ?? 950);
if (!Number.isInteger(limit) || limit < 1) throw new Error('Max requests must be a positive integer.');

try { process.loadEnvFile(new URL('../.env.local', import.meta.url)); } catch { /* the variable may come from the shell */ }
const apiKey = process.env.OMDB_API_KEY?.trim();
if (!apiKey) throw new Error('OMDB_API_KEY is not set in .env.local.');

async function readCatalog() {
  try {
    return { movies: JSON.parse(await readFile(devServerTempUrl, 'utf8')), fromTemp: true };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return { movies: JSON.parse(await readFile(catalogUrl, 'utf8')), fromTemp: false };
  }
}

const needsRating = (movie) => movie.externalIds?.imdb && movie.imdbRating == null && !movie.ratingSources?.imdb;
const found = new Map();

/** Windows refuses the rename while another program (the dev server) is reading the catalog. */
async function replaceCatalog() {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await rename(outputUrl, catalogUrl);
      return;
    } catch (error) {
      if (attempt === 10) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
}

/** Re-reads the catalog first, so ratings the dev server added meanwhile survive. */
async function save() {
  if (!found.size) return;
  const { movies, fromTemp } = await readCatalog();
  for (const movie of movies) {
    const source = found.get(movie.id);
    if (!source || !needsRating(movie)) continue;
    movie.ratingSources = { imdb: source, letterboxd: movie.ratingSources?.letterboxd ?? null };
    movie.imdbRating = source.rating;
  }
  await writeFile(outputUrl, `${JSON.stringify(movies, null, 2)}\n`);
  await replaceCatalog();
  if (fromTemp) await rm(devServerTempUrl, { force: true });
}

const pending = (await readCatalog()).movies.filter(needsRating)
  .sort((a, b) => (b.popularity?.wikimediaSitelinks ?? 0) - (a.popularity?.wikimediaSitelinks ?? 0));
console.log(`${pending.length} films have no IMDb rating; asking for up to ${Math.min(limit, pending.length)}.`);

let unavailable = 0;
let stopped = null;
try {
  for (const movie of pending.slice(0, limit)) {
    const url = new URL('https://www.omdbapi.com/');
    url.searchParams.set('apikey', apiKey);
    url.searchParams.set('i', movie.externalIds.imdb);
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
    const data = await response.json().catch(() => ({}));
    // 401 covers both a rejected key and a used-up daily limit: more requests won't help.
    if (response.status === 401 || /limit/i.test(data.Error ?? '')) {
      stopped = data.Error ?? 'HTTP 401';
      break;
    }
    if (response.status >= 500) {
      stopped = `HTTP ${response.status}`;
      break;
    }
    const rating = Number(data.imdbRating);
    if (data.Response === 'True' && data.imdbID === movie.externalIds.imdb && Number.isFinite(rating) && rating > 0 && rating <= 10) {
      found.set(movie.id, { provider: 'IMDb', rating, url: 'https://www.omdbapi.com/', retrievedAt: new Date().toISOString(), license: 'OMDb API Terms' });
      if (found.size % 100 === 0) console.log(`${found.size} ratings…`);
    } else {
      unavailable += 1;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
} catch (error) {
  stopped = error.message;
} finally {
  await save();
}

console.log(`Added ${found.size} ratings; ${unavailable} films had none on OMDb; ${pending.length - found.size} still missing.`);
if (stopped) {
  console.error(`Stopped early: ${stopped}`);
  process.exitCode = 1;
}
