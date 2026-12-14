// On-demand catalog import using official structured-data APIs, never page scraping.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const cacheDirectory = new URL('./.wikidata-cache/', import.meta.url);
await mkdir(cacheDirectory, { recursive: true });

// Animated features are typed Q202866/Q29168811 (anime: Q20650540) rather than Q11424 (film), so they are asked for too.
const query = 'SELECT DISTINCT ?film ?sitelinks WHERE { VALUES ?type { wd:Q11424 wd:Q202866 wd:Q29168811 wd:Q20650540 } ?film wdt:P31 ?type; wikibase:sitelinks ?sitelinks. FILTER(?sitelinks >= 35) } ORDER BY DESC(?sitelinks) LIMIT 4000';
const headers = { 'User-Agent': 'GuessIt-local-catalog/0.1 (educational movie game)', Accept: 'application/json' };
async function json(url) {
  const cacheFile = new URL(`${createHash('sha256').update(String(url)).digest('hex')}.json`, cacheDirectory);
  try { return JSON.parse(await readFile(cacheFile, 'utf8')); } catch { /* first import */ }
  for (let attempt = 0; attempt < 3; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(60000) });
    if (response.status === 429 && attempt < 2) {
      const retry = response.headers.get('retry-after');
      const delay = retry ? Number(retry) * 1000 : 30000;
      if (!Number.isFinite(delay) || delay > 60000) throw new Error(`API rate limit, Retry-After: ${retry}; retry later`);
      console.log(`API rate limit; respecting ${delay / 1000}s delay`);
      await new Promise((resolve) => setTimeout(resolve, delay));
      continue;
    }
    if (!response.ok) throw new Error(`Official API HTTP ${response.status}: ${url.origin}; ${(await response.text()).slice(0, 400)}`);
    const data = await response.json();
    if (!data.error) await writeFile(cacheFile, JSON.stringify(data));
    return data;
  }
}
const queryUrl = new URL('https://query.wikidata.org/sparql');
queryUrl.search = new URLSearchParams({ query, format: 'json' }).toString();
let selection;
try { selection = JSON.parse(await readFile(new URL('selection-popular-v4.json', cacheDirectory), 'utf8')); }
catch { selection = await json(queryUrl); await writeFile(new URL('selection-popular-v4.json', cacheDirectory), JSON.stringify(selection)); }
const legacy = JSON.parse(await readFile(new URL('../src/data/movies/catalog/movies.json', import.meta.url), 'utf8'));
// Additive: films already in the catalog are kept exactly as they are (their clues, and
// so the Moviedle daily answers, never shift); only films not yet in it are built.
const legacyIds = new Set(legacy.map((movie) => movie.id));
const ids = [...new Set(selection.results.bindings.map((row) => row.film.value.split('/').at(-1)))].filter((id) => !legacyIds.has(id));
const popularity = Object.fromEntries(selection.results.bindings.map((row) => [row.film.value.split('/').at(-1), Number(row.sitelinks.value)]));
if (selection.results.bindings.length < 100) throw new Error(`Only ${selection.results.bindings.length} films returned; catalog not changed`);

const cachedEntities = {};
for (const file of await readdir(cacheDirectory)) {
  if (!file.endsWith('.json')) continue;
  const data = JSON.parse(await readFile(new URL(file, cacheDirectory), 'utf8'));
  for (const [id, entity] of Object.entries(data.entities ?? {})) { const old = cachedEntities[id] ?? {}; cachedEntities[id] = { ...old, ...entity, labels: { ...old.labels, ...entity.labels }, aliases: { ...old.aliases, ...entity.aliases } }; }
}
async function entitiesFor(entityIds, props) {
  const entities = {};
  const missing = [];
  for (const id of entityIds) {
    const entity = cachedEntities[id];
    if (entity?.lastrevid && (!props.includes('labels') || entity.labels?.en?.value) && (!props.includes('claims') || (entity.claims && entity.aliases))) entities[id] = entity;
    else missing.push(id);
  }
  entityIds = missing;
  for (let start = 0; start < entityIds.length; start += 40) {
    console.log('Fetching', props, start, '/', entityIds.length);
    const url = new URL('https://www.wikidata.org/w/api.php');
    url.search = new URLSearchParams({ action: 'wbgetentities', maxlag: '5', ids: entityIds.slice(start, start + 40).join('|'), props, languages: 'en|tr', languagefallback: '1', format: 'json' }).toString();
    const result = await json(url);
    if (result.error) throw new Error(JSON.stringify(result.error));
    Object.assign(entities, result.entities);
  }
  return entities;
}
function rankedClaims(entity, property) {
  const claims = (entity.claims[property] ?? []).filter((claim) => claim.rank !== 'deprecated');
  return claims.some((claim) => claim.rank === 'preferred') ? claims.filter((claim) => claim.rank === 'preferred') : claims;
}
function values(entity, property) {
  return rankedClaims(entity, property).filter((claim) => claim.mainsnak.snaktype === 'value').map((claim) => claim.mainsnak.datavalue.value);
}
const entities = await entitiesFor(ids, 'labels|aliases|claims|info');
const actorFor = (entity) => ['P161', 'P725'].flatMap((property) => rankedClaims(entity, property).filter((claim) => claim.mainsnak.snaktype === 'value').map((claim, index) => ({ id: claim.mainsnak.datavalue.value.id, order: Number(claim.qualifiers?.P1545?.[0]?.datavalue?.value ?? 10000 + index) }))).sort((a,b) => a.order - b.order)[0]?.id;
const languageIds = [...new Set(Object.values(entities).flatMap((entity) => values(entity, 'P364').map((value) => value.id)))];
const languages = await entitiesFor(languageIds, 'labels|claims|info');
const relatedIds = [...new Set(Object.values(entities).flatMap((entity) => ['P57', 'P136', 'P495', 'P272'].flatMap((property) => values(entity, property).map((value) => value.id))))];
const labels = await entitiesFor([...new Set([...relatedIds, ...Object.values(entities).map(actorFor).filter(Boolean)])], 'labels|info');
function names(entity, property) {
  if (rankedClaims(entity, property).some((claim) => claim.mainsnak.snaktype !== 'value')) return null;
  const entries = values(entity, property);
  if (!entries.length) return null;
  const names = entries.map((value) => labels[value.id]?.labels?.en?.value ?? labels[value.id]?.labels?.tr?.value);
  // An unresolved name makes the set incomplete: don't claim a mismatch from partial data.
  return names.some((name) => !name) ? null : [...new Set(names)];
}
const candidates = ids.map((id) => {
  const entity = entities[id];
  const years = values(entity, 'P577').filter((value) => value.calendarmodel === 'http://www.wikidata.org/entity/Q1985727' && value.precision >= 9 && /^\+\d{4}-/.test(value.time)).map((value) => Number(value.time.slice(1, 5))).filter((year) => year >= 1888 && year <= new Date().getUTCFullYear());
  const durations = values(entity, 'P2047').map((value) => {
    const multiplier = { 'http://www.wikidata.org/entity/Q7727': 1, 'http://www.wikidata.org/entity/Q25235': 60, 'http://www.wikidata.org/entity/Q11574': 1 / 60 }[value.unit];
    return multiplier ? Number(value.amount) * multiplier : null;
  });
  const runtimes = [...new Set(durations)];
  const originalLanguages = new Set(values(entity, 'P364').flatMap((value) => ['P218', 'P220'].flatMap((property) => values(languages[value.id] ?? { claims: {} }, property))));
  const titles = values(entity, 'P1476').filter((value) => value.text);
  const originalTitle = titles.find((value) => originalLanguages.has(value.language))?.text ?? titles.find((value) => value.language === 'en')?.text ?? titles[0]?.text ?? null;
  const actorId = actorFor(entity);
  const actorName = labels[actorId]?.labels?.en?.value ?? labels[actorId]?.labels?.tr?.value;
  const rounded = runtimes.map((value) => value === null ? null : Math.round(value));
  const unscoped = rankedClaims(entity, 'P2047').filter((claim) => !claim.qualifiers || Object.keys(claim.qualifiers).every((key) => ['P7452', 'P1013'].includes(key))).map((claim) => claim.mainsnak.datavalue?.value).filter(Boolean).map((value) => { const multiplier = { 'http://www.wikidata.org/entity/Q7727': 1, 'http://www.wikidata.org/entity/Q25235': 60, 'http://www.wikidata.org/entity/Q11574': 1 / 60 }[value.unit]; return multiplier ? Math.round(Number(value.amount) * multiplier) : null; });
  const runtime = [...new Set(rounded)].length === 1 ? rounded[0] : unscoped.length && [...new Set(unscoped)].length === 1 ? unscoped[0] : null;
  return {
    id, title: entity.labels?.en?.value ?? originalTitle ?? entity.labels?.tr?.value,
    englishTitle: entity.labels?.en?.value ?? null,
    originalTitle,
    castHints: actorName ? [actorName] : null,
    aliases: [...new Set([...Object.values(entity.labels ?? {}).map((v) => v.value), ...Object.values(entity.aliases ?? {}).flat().map((v) => v.value), ...values(entity, 'P1476').map((v) => v.text)].filter(Boolean))],
    externalIds: { imdb: values(entity, 'P345')[0] ?? null, tmdb: values(entity, 'P4947')[0] ?? null },
    popularity: { wikimediaSitelinks: popularity[id] ?? 0 },
    ratingSources: { imdb: null, letterboxd: null },
    releaseYear: years.length ? Math.min(...years) : null,
    imdbRating: null, letterboxdRating: null,
    runtimeMinutes: rankedClaims(entity, 'P2047').every((claim) => claim.mainsnak.snaktype === 'value') && Number.isInteger(runtime) && runtime > 0 ? runtime : null,
    runtimeVariants: [...new Set(rounded.filter((value) => Number.isInteger(value) && value > 0))].sort((a,b) => a - b),
    genres: names(entity, 'P136'), directors: names(entity, 'P57'),
    productionCountries: names(entity, 'P495'), productionStudios: names(entity, 'P272'),
    source: { url: `https://www.wikidata.org/wiki/${id}`, revision: entity.lastrevid, retrievedAt: new Date().toISOString(), license: 'CC0-1.0' },
  };
});
// Shorts (Steamboat Willie, Pixar shorts) are not what players mean by a film.
const omittedIds = candidates.filter((movie) => !movie.title || !movie.releaseYear || (movie.runtimeMinutes !== null && movie.runtimeMinutes < 40)).map((movie) => movie.id);
const movies = [...legacy, ...candidates.filter((movie) => !omittedIds.includes(movie.id))];
console.log(`Adding ${movies.length - legacy.length} new films.`);
movies.sort((a,b) => (b.popularity?.wikimediaSitelinks ?? 0) - (a.popularity?.wikimediaSitelinks ?? 0) || a.id.localeCompare(b.id));
if (movies.length < 100) throw new Error(`Only ${movies.length} named films; catalog not changed`);
const directory = new URL('../src/data/movies/catalog/', import.meta.url);
const previousProvenance = JSON.parse(await readFile(new URL('provenance.json', directory), 'utf8'));
await mkdir(directory, { recursive: true });
await writeFile(new URL('movies.json', directory), `${JSON.stringify(movies, null, 2)}\n`);
await writeFile(new URL('provenance.json', directory), `${JSON.stringify({
  provider: 'Wikidata', license: 'CC0-1.0', retrievedAt: new Date().toISOString(), query,
  selection: 'Film and animated-film entities (Q11424, Q202866, Q29168811, Q20650540) by Wikimedia sitelink count (minimum 35, top 4000), added to the retained catalog without rebuilding existing records; shorts under 40 minutes omitted. Guessable records require title and year; missing comparison fields do not exclude popular films. Global coverage/popularity proxy; not audience ratings. Inspect distributions in quality report.',
  omittedIds: [...new Set([...(previousProvenance.omittedIds ?? []), ...omittedIds])],
  properties: { releaseYear: 'P577: earliest Gregorian publication year in 1888..import year; non-Gregorian dates excluded', englishTitle: 'English label with languagefallback=1; display title', originalTitle: 'P1476 matched to P364/P218; preserved as metadata/search alias', castHints: 'P161 or P725, first billed if P1545 is present', directors: 'P57', genres: 'P136', productionCountries: 'P495', productionStudios: 'P272 (production company, not distributor)', runtimeMinutes: 'P2047: nearest whole minute; preferred claims, then a unique unscoped duration; unresolved cut conflicts remain null' },
  ratingPolicy: 'No IMDb or Letterboxd data imported; all ratings null',
  entityRevisions: { ...previousProvenance.entityRevisions, ...Object.fromEntries(Object.values(labels).map((entity) => [entity.id, entity.lastrevid])) },
}, null, 2)}\n`);
console.log(`Saved ${movies.length} sourced films. Ratings: null only.`);
