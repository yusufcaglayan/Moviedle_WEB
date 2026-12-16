/** Actordle rules: pure functions, no React. A new star every day at 00:00 UTC, like Moviedle. */

export type Gender = 'male' | 'female';
export type Oscar = 'won' | 'nominee' | 'none';
export type Continent = 'africa' | 'europe' | 'asia' | 'north-america' | 'south-america' | 'oceania' | 'antarctica';

export interface Country {
  readonly id: string;
  readonly en: string;
  readonly tr: string;
  readonly continents: readonly string[];
}

export interface ActorFilm {
  readonly title: string;
  readonly trTitle: string;
  readonly year: number | null;
}

export interface Actor {
  readonly id: string;
  readonly name: string;
  readonly trName?: string;
  readonly gender: Gender;
  /** Citizenships, the country they were born in first (when they hold its citizenship). */
  readonly countries: readonly [Country, ...Country[]];
  readonly birthYear: number;
  readonly alive: boolean;
  readonly oscar: Oscar;
  readonly image: string;
  /** Wikimedia sitelinks: how widely known the actor is. */
  readonly sitelinks: number;
  /** Their best-known films in our catalog, most popular first. */
  readonly films: readonly ActorFilm[];
}

export interface ActorData {
  readonly daily: readonly string[];
  readonly actors: readonly Actor[];
}

export type Match = 'correct' | 'partial' | 'incorrect';
export interface Comparison {
  readonly gender: Match;
  readonly nationality: Match;
  readonly birthYear: Match;
  /** Which way the answer's birth year lies: 'up' = later, 'down' = earlier. */
  readonly birthDirection: 'up' | 'down' | null;
  readonly status: Match;
  readonly oscar: Match;
}

/** Birth years this close count as "near" (amber). */
export const NEAR_YEARS = 5;
/** Clues unlock after this many tries. */
export const FILM_CLUE_AFTER = 3;
export const INITIALS_CLUE_AFTER = 6;

export function compareActors(guess: Actor, answer: Actor): Comparison {
  // Nationality compares every citizenship (up to two are shown), since picking one "main"
  // country goes wrong for people born abroad (Amy Adams in Italy, Nicole Kidman in Hawaii).
  const shown = (actor: Actor) => actor.countries.slice(0, 2).map((country) => country.id).sort().join('|');
  const sameSet = shown(guess) === shown(answer);
  const shared = guess.countries.some((country) => answer.countries.some((other) => other.id === country.id));
  const continents = (actor: Actor) => actor.countries.slice(0, 2).flatMap((country) => country.continents);
  const sameContinent = continents(guess).some((continent) => continents(answer).includes(continent));
  const gap = answer.birthYear - guess.birthYear;
  const oscar: Match = guess.oscar === answer.oscar ? 'correct'
    : guess.oscar !== 'none' && answer.oscar !== 'none' ? 'partial' : 'incorrect';
  return {
    gender: guess.gender === answer.gender ? 'correct' : 'incorrect',
    nationality: sameSet ? 'correct' : shared || sameContinent ? 'partial' : 'incorrect',
    birthYear: gap === 0 ? 'correct' : Math.abs(gap) <= NEAR_YEARS ? 'partial' : 'incorrect',
    birthDirection: gap > 0 ? 'up' : gap < 0 ? 'down' : null,
    status: guess.alive === answer.alive ? 'correct' : 'incorrect',
    oscar,
  };
}

export function dayKey(now: Date): string {
  return now.toISOString().slice(0, 10);
}

export function millisecondsToNextCall(now: Date): number {
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) - now.getTime();
}

export function formatCountdown(milliseconds: number): string {
  const total = Math.max(0, Math.ceil(milliseconds / 1000));
  return [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60]
    .map((value) => String(value).padStart(2, '0')).join(':');
}

const FIRST_DAY = Date.UTC(2026, 11, 16);
/** Actordle number for a day: 1 on launch day. */
export function callNumber(now: Date): number {
  return Math.floor((Date.parse(dayKey(now)) - FIRST_DAY) / 86_400_000) + 1;
}

/** Today's star. The daily list is fixed, so every player gets the same actor. */
export function dailyActor(now: Date, data: ActorData): Actor {
  const byId = new Map(data.actors.map((actor) => [actor.id, actor]));
  const pool = data.daily.filter((id) => byId.has(id));
  const index = ((callNumber(now) - 1) % pool.length + pool.length) % pool.length;
  return byId.get(pool[index] ?? '')!;
}

/** Lower case, no accents: "Penélope" matches "penelope". */
export function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('en').replace(/[^a-z0-9ğüşıöç ]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Actors whose name (or Turkish name) contains every word typed; best-known first, name starts first. */
export function searchActors(actors: readonly Actor[], query: string, exclude: ReadonlySet<string>, limit = 8): Actor[] {
  const words = fold(query).split(' ').filter(Boolean);
  if (!words.length) return [];
  const hits: { actor: Actor; score: number }[] = [];
  for (const actor of actors) {
    if (exclude.has(actor.id)) continue;
    const names = [fold(actor.name), actor.trName ? fold(actor.trName) : ''];
    const match = names.find((name) => words.every((word) => name.includes(word)));
    if (match === undefined) continue;
    const first = words[0] ?? '';
    const parts = match.split(' ');
    // A whole word typed ("vince") beats a longer name that merely starts with it ("Vincent").
    const whole = words.filter((word) => parts.includes(word)).length;
    const starts = parts.some((part) => part.startsWith(first));
    hits.push({ actor, score: actor.sitelinks + actor.films.length * 10 + whole * 150 + (match.startsWith(first) ? 400 : starts ? 200 : 0) });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit).map((hit) => hit.actor);
}

export function initials(name: string): string {
  return name.split(/[\s-]+/).filter(Boolean).map((part) => `${part.charAt(0).toLocaleUpperCase()}.`).join(' ');
}

export function countryName(country: Country, language: 'en' | 'tr'): string {
  const short: Record<string, [string, string]> = {
    Q30: ['USA', 'ABD'], Q145: ['UK', 'Birleşik Krallık'], Q148: ['China', 'Çin'], Q15180: ['Soviet Union', 'Sovyetler Birliği'],
    Q884: ['South Korea', 'Güney Kore'], Q843: ['Pakistan', 'Pakistan'], Q865: ['Taiwan', 'Tayvan'],
  };
  const fixed = short[country.id];
  if (fixed) return language === 'en' ? fixed[0] : fixed[1];
  return language === 'en' ? country.en : country.tr;
}

/** "USA", or "UK / USA" for two citizenships. */
export function nationalityText(actor: Actor, language: 'en' | 'tr'): string {
  return actor.countries.slice(0, 2).map((country) => countryName(country, language)).join(' / ');
}
