// Builds src/data/actors/actors.json for Actordle from Wikidata's official SPARQL endpoint (CC0).
// Guessable actors: well-known film actors (60+ Wikimedia sitelinks) plus every cast name in the
// film catalog. Daily answers: actors who appear in at least two catalog films and are widely known.
// Run: node scripts/build-actors.mjs  (answers are cached in scripts/.wikidata-cache/)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const cache = new URL('./.wikidata-cache/actors/', import.meta.url);
await mkdir(cache, { recursive: true });
const headers = { 'User-Agent': 'GuessIt-local-catalog/0.1 (educational movie game)', Accept: 'application/sparql-results+json' };

async function sparql(query) {
  const file = new URL(`${createHash('sha256').update(query).digest('hex')}.json`, cache);
  try { return JSON.parse(await readFile(file, 'utf8')); } catch { /* not cached yet */ }
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await new Promise((resolve) => setTimeout(resolve, 15000 * attempt));
    const response = await fetch('https://query.wikidata.org/sparql', {
      method: 'POST', headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ query }), signal: AbortSignal.timeout(90000),
    }).catch((error) => ({ ok: false, status: String(error) }));
    if (!response.ok) { console.log('SPARQL retry', response.status); continue; }
    const rows = await response.json().then((data) => data.results.bindings).catch(() => null);
    if (!rows) { console.log('SPARQL retry: answer cut off'); continue; }
    await writeFile(file, JSON.stringify(rows));
    return rows;
  }
  throw new Error('Wikidata SPARQL failed; nothing written');
}

const id = (value) => value.split('/').at(-1);
const movies = JSON.parse(await readFile(new URL('../src/data/movies/catalog/movies.json', import.meta.url), 'utf8'));

// Catalog films per cast name, most popular film first (used for the "notable film" clue).
const filmsByName = new Map();
for (const movie of [...movies].sort((a, b) => (b.popularity?.wikimediaSitelinks ?? 0) - (a.popularity?.wikimediaSitelinks ?? 0))) {
  for (const name of movie.castHints ?? []) {
    if (!filmsByName.has(name)) filmsByName.set(name, []);
    filmsByName.get(name).push({ title: movie.englishTitle ?? movie.title, trTitle: movie.title, year: movie.releaseYear ?? null });
  }
}

// 1. Well-known actors.
const popular = await sparql(`SELECT DISTINCT ?p WHERE { VALUES ?occ { wd:Q10800557 wd:Q33999 } ?p wdt:P106 ?occ ; wikibase:sitelinks ?links . FILTER(?links >= 60) ?p wdt:P31 wd:Q5 . }`);
const ids = new Set(popular.map((row) => id(row.p.value)));

// 2. Cast names from the film catalog, resolved by English or multilingual ("mul") label;
// the most-linked person wins.
const names = [...filmsByName.keys()];
const castIdByName = new Map();
for (let start = 0; start < names.length; start += 120) {
  const values = names.slice(start, start + 120).flatMap((name) => [`${JSON.stringify(name)}@en`, `${JSON.stringify(name)}@mul`]).join(' ');
  const rows = await sparql(`SELECT ?p ?name ?links WHERE { VALUES ?name { ${values} } ?p rdfs:label ?name ; wdt:P31 wd:Q5 ; wikibase:sitelinks ?links . }`);
  for (const row of rows) {
    const best = castIdByName.get(row.name.value);
    if (!best || Number(row.links.value) > best.links) castIdByName.set(row.name.value, { id: id(row.p.value), links: Number(row.links.value) });
  }
  console.log('Resolved cast names', Math.min(start + 120, names.length), '/', names.length);
}
for (const { id: person } of castIdByName.values()) ids.add(person);

// 3. Details, in batches.
const people = new Map();
const all = [...ids];
for (let start = 0; start < all.length; start += 150) {
  const values = all.slice(start, start + 150).map((person) => `wd:${person}`).join(' ');
  const rows = await sparql(`SELECT ?p ?en ?mul ?tr ?gender ?birth ?death ?image ?links ?country ?countryEn ?countryTr ?continent ?ended ?birthCountry ?oscar ?nominee WHERE {
    VALUES ?p { ${values} }
    ?p wikibase:sitelinks ?links .
    OPTIONAL { ?p rdfs:label ?en FILTER(lang(?en) = 'en') }
    OPTIONAL { ?p rdfs:label ?mul FILTER(lang(?mul) = 'mul') }
    OPTIONAL { ?p rdfs:label ?tr FILTER(lang(?tr) = 'tr') }
    OPTIONAL { ?p wdt:P21 ?gender }
    OPTIONAL { ?p wdt:P569 ?birth }
    OPTIONAL { ?p wdt:P570 ?death }
    OPTIONAL { ?p wdt:P18 ?image }
    OPTIONAL { ?p wdt:P19/wdt:P17 ?birthCountry }
    OPTIONAL { ?p wdt:P27 ?country .
      OPTIONAL { ?country rdfs:label ?countryEn FILTER(lang(?countryEn) = 'en') }
      OPTIONAL { ?country rdfs:label ?countryTr FILTER(lang(?countryTr) = 'tr') }
      OPTIONAL { ?country wdt:P30 ?continent }
      OPTIONAL { ?country wdt:P576 ?ended } }
    OPTIONAL { ?p wdt:P166 ?oscar . ?oscar wdt:P31 wd:Q19020 }
    OPTIONAL { ?p wdt:P1411 ?nominee . ?nominee wdt:P31 wd:Q19020 }
  }`);
  for (const row of rows) {
    const key = id(row.p.value);
    const person = people.get(key) ?? { id: key, countries: new Map(), birthCountries: new Set(), links: Number(row.links.value), oscar: 'none' };
    people.set(key, person);
    person.en ??= row.en?.value ?? row.mul?.value; person.tr ??= row.tr?.value;
    person.gender ??= row.gender && id(row.gender.value);
    person.birth ??= row.birth?.value; person.death ??= row.death?.value;
    person.image ??= row.image?.value;
    if (row.birthCountry) person.birthCountries.add(id(row.birthCountry.value));
    if (row.country) {
      const country = person.countries.get(id(row.country.value)) ?? { id: id(row.country.value), en: row.countryEn?.value, tr: row.countryTr?.value, continents: new Set(), ended: !!row.ended };
      if (row.continent) country.continents.add(id(row.continent.value));
      person.countries.set(country.id, country);
    }
    if (row.oscar) person.oscar = 'won';
    else if (row.nominee && person.oscar === 'none') person.oscar = 'nominee';
  }
  console.log('Details', Math.min(start + 150, all.length), '/', all.length);
}

// Continents of the world, shortened (Oceania/Australia are one).
const continent = { Q15: 'africa', Q46: 'europe', Q48: 'asia', Q49: 'north-america', Q18: 'south-america', Q538: 'oceania', Q3960: 'oceania', Q55643: 'oceania', Q51: 'antarctica', Q27611: 'north-america' };
const gender = { Q6581097: 'male', Q6581072: 'female', Q2449503: 'male', Q1052281: 'female' };
const commons = (url) => `https://commons.wikimedia.org/wiki/Special:FilePath/${url.split('/Special:FilePath/')[1]}?width=240`;

const nameById = new Map([...castIdByName].map(([name, value]) => [value.id, name]));
const actors = [];
for (const person of people.values()) {
  const name = nameById.get(person.id) ?? person.en;
  const year = person.birth ? Number(person.birth.slice(0, 5).replace(/^\+/, '').slice(0, 4)) : NaN;
  if (!name || /^Q\d+$/.test(name) || !gender[person.gender] || !Number.isFinite(year) || year < 1850 || !person.image) continue;
  // Main nationality: a country that still exists, preferring the one they were born in.
  const countries = [...person.countries.values()].filter((country) => country.en && !country.ended && country.continents.size);
  countries.sort((a, b) => Number(person.birthCountries.has(b.id)) - Number(person.birthCountries.has(a.id)));
  if (!countries.length) continue;
  const films = filmsByName.get(name) ?? [];
  actors.push({
    id: person.id,
    name,
    ...(person.tr && person.tr !== name ? { trName: person.tr } : {}),
    gender: gender[person.gender],
    countries: countries.slice(0, 3).map((country) => ({ id: country.id, en: country.en, tr: country.tr ?? country.en, continents: [...new Set([...country.continents].map((c) => continent[c]).filter(Boolean))] })),
    birthYear: year,
    alive: !person.death,
    oscar: person.oscar,
    image: commons(person.image),
    sitelinks: person.links,
    films: films.slice(0, 3),
  });
}
actors.sort((a, b) => b.sitelinks - a.sitelinks);

// Daily answers: in two or more catalog films and widely known. Order is shuffled once with a fixed seed
// so the same day always gets the same star; new actors are appended, never reshuffled in.
const previous = await readFile(new URL('../src/data/actors/actors.json', import.meta.url), 'utf8').then(JSON.parse).catch(() => ({ daily: [] }));
let seed = 20261216;
const random = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
// Silent-era stars (born before 1900) and little-known actors are guessable but never the answer.
const fair = (actor) => actor.films.length >= 2 && actor.sitelinks >= 55 && actor.birthYear >= 1900;
const eligible = actors.filter(fair).map((actor) => actor.id);
for (let i = eligible.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [eligible[i], eligible[j]] = [eligible[j], eligible[i]]; }
const known = new Set(actors.map((actor) => actor.id));
const fairIds = new Set(eligible);
const daily = [...previous.daily.filter((actor) => known.has(actor) && fairIds.has(actor)), ...eligible.filter((actor) => !previous.daily.includes(actor))];

await mkdir(new URL('../src/data/actors/', import.meta.url), { recursive: true });
await writeFile(new URL('../src/data/actors/actors.json', import.meta.url), JSON.stringify({
  source: { provider: 'Wikidata', license: 'CC0-1.0', portraits: 'Wikimedia Commons (each file has its own licence)', retrievedAt: new Date().toISOString().slice(0, 10) },
  daily,
  actors,
}, null, 1) + '\n');
console.log(`${actors.length} actors, ${daily.length} daily answers`);
