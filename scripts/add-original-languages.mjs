// Adds each catalog film's original language(s) (Wikidata P364) without
// re-importing anything else: titles, clues and the daily pool stay as they are.
// Uses the local Wikidata cache first and the official wbgetentities API for the rest.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const cacheDirectory = new URL('./.wikidata-cache/', import.meta.url);
await mkdir(cacheDirectory, { recursive: true });
const catalogUrl = new URL('../src/data/movies/catalog/movies.json', import.meta.url);
const labelsUrl = new URL('../src/data/movies/catalog/language-labels.json', import.meta.url);
const headers = { 'User-Agent': 'GuessIt-local-catalog/0.1 (educational movie game)', Accept: 'application/json' };

async function json(url) {
  const cacheFile = new URL(`${createHash('sha256').update(String(url)).digest('hex')}.json`, cacheDirectory);
  try { return JSON.parse(await readFile(cacheFile, 'utf8')); } catch { /* not cached */ }
  for (let attempt = 0; attempt < 3; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(60000) });
    if (response.status === 429 && attempt < 2) {
      const retry = Number(response.headers.get('retry-after') ?? 30);
      if (retry > 60) throw new Error(`API rate limit, Retry-After ${retry}s; retry later`);
      await new Promise((resolve) => setTimeout(resolve, retry * 1000));
      continue;
    }
    if (!response.ok) throw new Error(`Wikidata HTTP ${response.status}`);
    const data = await response.json();
    if (!data.error) await writeFile(cacheFile, JSON.stringify(data));
    return data;
  }
  throw new Error('Wikidata request failed');
}

const cached = {};
for (const file of await readdir(cacheDirectory)) {
  if (!file.endsWith('.json')) continue;
  const data = JSON.parse(await readFile(new URL(file, cacheDirectory), 'utf8'));
  for (const [id, entity] of Object.entries(data.entities ?? {})) {
    const old = cached[id] ?? {};
    cached[id] = { ...old, ...entity, labels: { ...old.labels, ...entity.labels }, claims: entity.claims ?? old.claims };
  }
}

async function entities(ids, props, ready) {
  const found = {};
  const missing = ids.filter((id) => { if (cached[id] && ready(cached[id])) { found[id] = cached[id]; return false; } return true; });
  for (let start = 0; start < missing.length; start += 40) {
    console.log(`Fetching ${props} ${start}/${missing.length}`);
    const url = new URL('https://www.wikidata.org/w/api.php');
    url.search = new URLSearchParams({ action: 'wbgetentities', maxlag: '5', ids: missing.slice(start, start + 40).join('|'), props, languages: 'en|tr', languagefallback: '1', format: 'json' }).toString();
    const result = await json(url);
    if (result.error) throw new Error(JSON.stringify(result.error));
    Object.assign(found, result.entities);
  }
  return found;
}

function values(entity, property) {
  const claims = (entity.claims?.[property] ?? []).filter((claim) => claim.rank !== 'deprecated');
  const ranked = claims.some((claim) => claim.rank === 'preferred') ? claims.filter((claim) => claim.rank === 'preferred') : claims;
  return ranked.filter((claim) => claim.mainsnak.snaktype === 'value').map((claim) => claim.mainsnak.datavalue.value.id);
}

const movies = JSON.parse(await readFile(catalogUrl, 'utf8'));
const films = await entities(movies.map((movie) => movie.id), 'claims|info', (entity) => !!entity.claims);
const languageIds = [...new Set(Object.values(films).flatMap((entity) => values(entity, 'P364')))];
const languages = await entities(languageIds, 'labels|info', (entity) => !!entity.labels?.en?.value);
// Regional varieties read as the language a viewer would name: "American English" is English,
// "Standard Chinese", "Mandarin" and "Cantonese" are Chinese.
const VARIETIES = { 'American English': 'English', 'British English': 'English', 'Australian English': 'English', 'Canadian English': 'English', 'Indian English': 'English', 'Irish English': 'English', 'Scottish English': 'English', 'Brazilian Portuguese': 'Portuguese', 'European Portuguese': 'Portuguese', 'Standard Chinese': 'Chinese', 'Mandarin': 'Chinese', 'Mandarin Chinese': 'Chinese', 'Cantonese': 'Chinese', 'Yue Chinese': 'Chinese', 'Mexican Spanish': 'Spanish', 'Latin American Spanish': 'Spanish', 'Quebec French': 'French', 'Canadian French': 'French', 'Swiss German': 'German', 'Austrian German': 'German', 'Standard German': 'German', 'Modern Standard Arabic': 'Arabic', 'Egyptian Arabic': 'Arabic', 'Levantine Arabic': 'Arabic' };
const english = (id) => {
  const name = languages[id]?.labels?.en?.value?.replace(/ language$/i, '').replace(/^./, (c) => c.toUpperCase());
  return name ? VARIETIES[name] ?? name : undefined;
};

const labels = {};
let filled = 0;
for (const movie of movies) {
  const ids = films[movie.id] ? values(films[movie.id], 'P364') : [];
  const names = ids.map(english);
  // An unresolved language makes the set incomplete: store null rather than a partial list.
  movie.originalLanguages = names.length && names.every(Boolean) ? [...new Set(names)] : null;
  if (movie.originalLanguages) filled += 1;
  for (const id of ids) {
    const name = english(id);
    const turkish = languages[id]?.labels?.tr?.value;
    if (name && VARIETIES[languages[id]?.labels?.en?.value?.replace(/ language$/i, '')] ) continue;
    if (name && turkish && languages[id]?.labels?.tr?.language === 'tr') labels[name] = turkish.replace(/^./, (c) => c.toLocaleUpperCase('tr'));
  }
}
await writeFile(catalogUrl, `${JSON.stringify(movies, null, 2)}\n`);
await writeFile(labelsUrl, `${JSON.stringify(Object.fromEntries(Object.entries(labels).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`);
console.log(`Original languages for ${filled}/${movies.length} films; ${Object.keys(labels).length} Turkish labels.`);
