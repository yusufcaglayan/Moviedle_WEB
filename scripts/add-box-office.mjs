// Builds src/data/movies/catalog/box-office.json for the Box Office (higher or lower) game.
//
// Gross: the "gross" field of the film's English Wikipedia infobox, which editors keep
// current (re-releases included) and which is the worldwide figure by convention. Only
// US-dollar amounts are read; a field in another currency is ignored. When the infobox
// has no usable figure, Wikidata P2142 "box office" in US dollars (Q4917) with "valid in
// place" (P3005) = worldwide (Q13780930) is used instead (largest such statement; skipped
// if a single-country figure is larger). The two are compared and large disagreements
// are printed for review. Figures are nominal (not adjusted for inflation). Attendance (tickets sold) is not
// used: Wikidata has it only for scattered countries, not worldwide.
//
// Poster: the lead image of the film's English Wikipedia article (PageImages API),
// which for films is the theatrical poster. Only the image URL and the article are
// stored; nothing is downloaded or re-hosted. Films with no image are skipped.
//
// Uses the local Wikidata cache (scripts/.wikidata-cache) for claims, the official
// wbgetentities API for enwiki sitelinks and the Wikipedia query API for the infobox
// (section 0 wikitext) and images. Serial requests, 2 s apart, maxlag=5, cached.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { parseInfoboxGross } from './box-office-gross.mjs';

const cacheDirectory = new URL('./.wikidata-cache/', import.meta.url);
await mkdir(cacheDirectory, { recursive: true });
const catalogUrl = new URL('../src/data/movies/catalog/movies.json', import.meta.url);
const outputUrl = new URL('../src/data/movies/catalog/box-office.json', import.meta.url);
const headers = { 'User-Agent': 'GuessIt-local-catalog/0.1 (educational movie game)', Accept: 'application/json' };
const WORLDWIDE = 'Q13780930';
const USD = 'http://www.wikidata.org/entity/Q4917';
const MIN_GROSS = 1_000_000;

async function json(url) {
  const cacheFile = new URL(`${createHash('sha256').update(String(url)).digest('hex')}.json`, cacheDirectory);
  try { return JSON.parse(await readFile(cacheFile, 'utf8')); } catch { /* not cached */ }
  for (let attempt = 0; attempt < 3; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(60000) });
    if (response.status === 429 && attempt < 2) {
      const retry = Number(response.headers.get('retry-after') ?? 30);
      if (retry > 60) throw new Error(`API rate limit, Retry-After ${retry}s; retry later`);
      await new Promise((resolve) => setTimeout(resolve, retry * 1000));
      continue;
    }
    if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
    const data = await response.json();
    if (!data.error) await writeFile(cacheFile, JSON.stringify(data));
    return data;
  }
  throw new Error('Request failed');
}

const movies = JSON.parse(await readFile(catalogUrl, 'utf8'));
const ids = new Set(movies.map((movie) => movie.id));
const claims = {};
for (const file of await readdir(cacheDirectory)) {
  if (!file.endsWith('.json')) continue;
  const data = JSON.parse(await readFile(new URL(file, cacheDirectory), 'utf8'));
  for (const [id, entity] of Object.entries(data.entities ?? {})) if (ids.has(id) && entity.claims) claims[id] = entity.claims;
}

function gross(id) {
  const statements = (claims[id]?.P2142 ?? []).filter((claim) => claim.rank !== 'deprecated' && claim.mainsnak.snaktype === 'value' && claim.mainsnak.datavalue.value.unit === USD);
  const places = (claim) => (claim.qualifiers?.P3005 ?? []).map((q) => q.datavalue?.value?.id);
  const worldwide = statements.filter((claim) => places(claim).includes(WORLDWIDE));
  if (!worldwide.length) return null;
  const amount = (claim) => Math.round(Number(claim.mainsnak.datavalue.value.amount));
  const best = Math.max(...worldwide.map(amount));
  const local = statements.filter((claim) => places(claim).length && !places(claim).includes(WORLDWIDE)).map(amount);
  if (!Number.isFinite(best) || best < MIN_GROSS || local.some((value) => value > best)) return null;
  return best;
}

// English Wikipedia article titles.
const enwiki = {};
const sitelinkIds = movies.map((movie) => movie.id);
for (let start = 0; start < sitelinkIds.length; start += 40) {
  console.log(`Sitelinks ${start}/${sitelinkIds.length}`);
  const url = new URL('https://www.wikidata.org/w/api.php');
  url.search = new URLSearchParams({ action: 'wbgetentities', maxlag: '5', ids: sitelinkIds.slice(start, start + 40).join('|'), props: 'sitelinks', sitefilter: 'enwiki', format: 'json' }).toString();
  const result = await json(url);
  for (const [id, entity] of Object.entries(result.entities ?? {})) if (entity.sitelinks?.enwiki?.title) enwiki[id] = entity.sitelinks.enwiki.title;
}

const titles = Object.values(enwiki);
const follow = (result) => {
  const redirect = Object.fromEntries([...(result.query?.normalized ?? []), ...(result.query?.redirects ?? [])].map((r) => [r.from, r.to]));
  return (title) => { let resolved = title; for (let i = 0; i < 3 && redirect[resolved]; i++) resolved = redirect[resolved]; return resolved; };
};

// Infobox gross from the lead section's wikitext.
const infobox = {};
for (let start = 0; start < titles.length; start += 50) {
  console.log(`Infoboxes ${start}/${titles.length}`);
  const url = new URL('https://en.wikipedia.org/w/api.php');
  url.search = new URLSearchParams({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', rvsection: '0', redirects: '1', titles: titles.slice(start, start + 50).join('|'), format: 'json', formatversion: '2', maxlag: '5' }).toString();
  const result = await json(url);
  const resolve = follow(result);
  const byTitle = Object.fromEntries((result.query?.pages ?? []).map((page) => [page.title, page.revisions?.[0]?.slots?.main?.content ?? '']));
  for (const title of titles.slice(start, start + 50)) {
    const field = byTitle[resolve(title)]?.match(/\|\s*gross\s*=([^\n]*)/)?.[1];
    if (field) infobox[title] = parseInfoboxGross(field);
  }
}

// Lead images (posters) of those articles.
const images = {};
for (let start = 0; start < titles.length; start += 50) {
  console.log(`Posters ${start}/${titles.length}`);
  const url = new URL('https://en.wikipedia.org/w/api.php');
  url.search = new URLSearchParams({ action: 'query', prop: 'pageimages', piprop: 'thumbnail|name', pithumbsize: '500', pilicense: 'any', redirects: '1', titles: titles.slice(start, start + 50).join('|'), format: 'json', formatversion: '2', maxlag: '5' }).toString();
  const result = await json(url);
  const resolve = follow(result);
  const byTitle = Object.fromEntries((result.query?.pages ?? []).filter((page) => page.thumbnail?.source).map((page) => [page.title, page.thumbnail.source]));
  for (const title of titles.slice(start, start + 50)) if (byTitle[resolve(title)]) images[title] = byTitle[resolve(title)].replace(/\?.*$/, '');
}

let fromInfobox = 0;
const disagreements = [];
const withGross = movies.map((movie) => {
  const fromWikipedia = enwiki[movie.id] ? infobox[enwiki[movie.id]] ?? null : null;
  const fromWikidata = gross(movie.id);
  if (fromWikipedia && fromWikidata && Math.max(fromWikipedia, fromWikidata) / Math.min(fromWikipedia, fromWikidata) > 1.5) disagreements.push(`${movie.title} (${movie.releaseYear}): Wikipedia ${fromWikipedia}, Wikidata ${fromWikidata}`);
  if (fromWikipedia) fromInfobox += 1;
  const value = fromWikipedia ?? fromWikidata;
  return { movie, gross: value && value >= MIN_GROSS ? value : null, source: fromWikipedia ? 'wikipedia' : 'wikidata' };
}).filter((entry) => entry.gross);
console.log(`${withGross.length} films with a USD gross (${fromInfobox} from the Wikipedia infobox)`);
console.log(`Wikipedia and Wikidata differ by more than 1.5x for ${disagreements.length} films:\n  ${disagreements.slice(0, 40).join('\n  ')}`);

const retrievedAt = new Date().toISOString();
const films = withGross
  .filter(({ movie }) => enwiki[movie.id] && images[enwiki[movie.id]])
  // Logos and screenshots are not posters; a poster file is almost always a jpg/png/webp.
  .filter(({ movie }) => /\.(jpe?g|png|webp)(\/|$)/i.test(images[enwiki[movie.id]]))
  .map(({ movie, gross: worldwideGrossUsd, source }) => ({
    id: movie.id,
    title: movie.title,
    releaseYear: movie.releaseYear,
    worldwideGrossUsd,
    grossSource: source,
    poster: images[enwiki[movie.id]],
    wikipedia: `https://en.wikipedia.org/wiki/${encodeURIComponent(enwiki[movie.id].replaceAll(' ', '_'))}`,
    sitelinks: movie.popularity?.wikimediaSitelinks ?? 0,
    directors: movie.directors ?? [],
  }))
  .sort((a, b) => b.worldwideGrossUsd - a.worldwideGrossUsd);

await writeFile(outputUrl, `${JSON.stringify({
  provider: 'English Wikipedia infobox "gross" (USD), falling back to Wikidata P2142 (worldwide, USD); posters from English Wikipedia PageImages',
  license: 'Gross figures are facts read from Wikipedia (CC BY-SA 4.0 text) and Wikidata (CC0-1.0); grossSource says which. Posters: hotlinked from Wikimedia; most are non-free and used under the uploader’s fair-use rationale, linked to their article.',
  retrievedAt,
  films,
}, null, 2)}\n`);
console.log(`Wrote ${films.length} films`);
