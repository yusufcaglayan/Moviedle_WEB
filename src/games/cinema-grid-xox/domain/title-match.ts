import type { Movie } from '../../../data/movies';
import { normalizeTitle } from '../../../data/movies/local-movie-repository';

/**
 * Title matching for FilmTacToe's title-only dropdown. Results never depend
 * on a square's categories. Several kinds of query are understood:
 *  - exact titles, Turkish and original titles, and aliases ("esaretin bedeli")
 *  - typos ("intersteler"), missing spaces ("fightclub"), a dropped "the"
 *  - part of a long title ("lord of the rings", "prisoner of azkaban")
 *  - sequel numbers written any way ("godfather 2", "part ii", "john wick 4")
 *  - a word still being typed ("intersl" → Interstellar)
 * A vague query such as "the" or "star" recognises nothing.
 */

export interface TitleIndexEntry {
  readonly movie: Movie;
  /** Each name as normalized match tokens (see tokensOf). */
  readonly names: readonly TitleName[];
  readonly popularity: number;
}

export interface TitleName {
  readonly tokens: readonly string[];
  /** The film's own title (not a translation or alternative name). */
  readonly primary: boolean;
}

export type TitleIndex = readonly TitleIndexEntry[];

/** Below this score the query is treated as "no film recognised". */
export const MATCH_THRESHOLD = 0.72;

const ROMAN: Record<string, string> = { ii: '2', iii: '3', iv: '4', vi: '6', vii: '7', viii: '8', ix: '9' };
const LATE_ROMAN: Record<string, string> = { v: '5', x: '10' };
const NUMBER_WORDS: Record<string, string> = { two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', iki: '2', uc: '3', dort: '4', bes: '5' };
/** Words that sequel titles use inconsistently ("Part II", "Chapter 4", "Vol. 1"). */
const FILLER = new Set(['part', 'chapter', 'vol', 'volume', 'episode', 'bolum']);
const STOPWORDS = new Set(['the', 'a', 'an', 'of', 'and', 'in', 'on', 'to', 'for', 'ile', 've', 'bir']);

/**
 * Normalized tokens of a title, with sequel numbers written the same way
 * everywhere: "The Godfather Part II" → [the, godfather, 2].
 */
export function tokensOf(value: string): string[] {
  const words = normalizeTitle(value).split(' ').filter(Boolean);
  return words
    .map((word, position) => ROMAN[word] ?? (position > 0 ? LATE_ROMAN[word] : undefined) ?? NUMBER_WORDS[word] ?? word)
    .filter((word, position, all) => !(FILLER.has(word) && all.length > 1 && position > 0));
}

export function buildTitleIndex(movies: readonly Movie[]): TitleIndex {
  return movies.map((movie) => {
    const primary = [movie.title, movie.englishTitle].filter((name): name is string => !!name);
    const others = [movie.originalTitle, ...(movie.aliases ?? [])].filter((name): name is string => !!name);
    const seen = new Set<string>();
    const names: TitleName[] = [];
    for (const [list, isPrimary] of [[primary, true], [others, false]] as const) {
      for (const name of list) {
        const tokens = tokensOf(name);
        const key = tokens.join(' ');
        if (!key || seen.has(key)) continue;
        seen.add(key);
        names.push({ tokens, primary: isPrimary });
      }
    }
    return { movie, names, popularity: movie.popularity?.wikimediaSitelinks ?? 0 };
  });
}

/** Edit distance where swapping two neighbouring letters ("godfahter") counts as one typo. */
function levenshtein(a: string, b: string, limit = Infinity): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let before: number[] = [];
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    let best = i;
    for (let j = 1; j <= b.length; j += 1) {
      let value = Math.min(previous[j]! + 1, current[j - 1]! + 1, previous[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) value = Math.min(value, before[j - 2]! + 1);
      current.push(value);
      if (value < best) best = value;
    }
    if (best > limit) return limit + 1;
    before = previous;
    previous = current;
  }
  return previous[b.length]!;
}

const similarity = (a: string, b: string) => {
  const longest = Math.max(a.length, b.length);
  if (!longest) return 0;
  const limit = Math.floor(longest * (1 - MATCH_THRESHOLD)) + 1;
  return 1 - Math.min(levenshtein(a, b, limit), longest) / longest;
};

const tokenTolerance = (token: string) => token.length >= 8 ? 2 : token.length >= 5 ? 1 : 0;
const tokenFits = (typed: string, real: string) => typed === real || (/\D/.test(real) && levenshtein(typed, real, tokenTolerance(real)) <= tokenTolerance(real));
/** The last word may still be half-typed: "interst" counts as the start of "interstellar". */
const prefixFits = (typed: string, real: string) => typed.length >= 3 && real.startsWith(typed);
const meaningful = (tokens: readonly string[]) => tokens.filter((token) => !STOPWORDS.has(token));

/** The query appears as a run of whole words inside the name ("lord of the rings"). */
function containsRun(query: readonly string[], name: readonly string[], strict: boolean): boolean {
  for (let start = 0; start + query.length <= name.length; start += 1) {
    const fits = query.every((token, offset) => {
      const real = name[start + offset]!;
      const same = strict ? token === real : tokenFits(token, real);
      return offset === query.length - 1 ? same || prefixFits(token, real) : same;
    });
    if (fits) return true;
  }
  return false;
}

/** Every meaningful query word is found somewhere in the name ("pirates caribbean"). */
function containsAll(query: readonly string[], name: readonly string[]): boolean {
  const used = new Set<number>();
  return query.every((token, position) => {
    const last = position === query.length - 1;
    const index = name.findIndex((real, at) => !used.has(at) && (tokenFits(token, real) || (last && prefixFits(token, real))));
    if (index === -1) return false;
    used.add(index);
    return true;
  });
}

const digits = (tokens: readonly string[]) => tokens.filter((token) => /^\d+$/.test(token));

function scoreName(query: readonly string[], { tokens: name, primary }: TitleName): number {
  const q = query.join(' ');
  const n = name.join(' ');
  // Typed exactly: beats any near miss, however popular ("aliens" is Aliens, not Alien).
  if (q === n) return 1.1;
  const withoutArticle = name[0] === 'the' && name.length > 1 ? name.slice(1) : null;
  if (withoutArticle && q === withoutArticle.join(' ')) return 1.08;
  // Same letters, spaces aside: "fightclub", "spiderman", "lalaland".
  if (q.replace(/ /g, '') === n.replace(/ /g, '')) return 1.05;
  // Very short titles (Up, Her, Tár) must be typed exactly, or every short query would hit one.
  if (n.replace(/ /g, '').length <= 4) return 0;
  // A sequel number has to agree: "rocky 2" is never Rocky V, "harry potter 3" never Part 1.
  const nameDigits = digits(name);
  if (!digits(query).every((digit) => nameDigits.includes(digit))) return 0;

  const whole = Math.max(similarity(q, n), withoutArticle ? similarity(q, withoutArticle.join(' ')) * 0.98 : 0);
  if (whole >= 0.85) return 0.9 + whole * 0.1;

  const words = meaningful(query);
  const letters = words.join('').length;
  // Part of a longer title. Ties go to the better-known film below.
  if (query.length >= 2 && letters >= 4 && words.length && containsRun(query, name, words.length === 1)) return 0.94;
  if (words.length >= 2 && letters >= 6 && containsAll(words, meaningful(name))) return 0.86;
  // One word out of a longer title ("django", "endgame"): only a whole word of the
  // film's own title, so a stray word in a foreign alias can't pull in another film.
  if (words.length === 1 && (letters >= 5 || /^\d{4}$/.test(words[0]!)) && primary && name.includes(words[0]!)) return 0.9;
  // A distinctive word still being typed ("interst", "incep"). Keep this
  // below whole-word/typo matches, and don't suggest from vague short words.
  if (words.length === 1 && letters >= 5 && primary && meaningful(name).some((word) => prefixFits(words[0]!, word))) return 0.82;
  // Otherwise only a close spelling counts; a loose one picks the wrong film ("walle" ≠ The Wall).
  return whole >= 0.8 ? whole : 0;
}

export interface TitleMatch {
  readonly movie: Movie;
  readonly score: number;
}

/** Films the query might mean, best first. Near-equal scores go to the better-known film. */
export function rankTitles(index: TitleIndex, query: string, excludedIds: readonly string[] = [], limit = 4): TitleMatch[] {
  const tokens = tokensOf(query);
  if (normalizeTitle(query).replace(/ /g, '').length < 2) return [];
  const excluded = new Set(excludedIds);
  const found: (TitleMatch & { popularity: number })[] = [];
  for (const entry of index) {
    if (excluded.has(entry.movie.id)) continue;
    let score = 0;
    for (const name of entry.names) score = Math.max(score, scoreName(tokens, name));
    if (score >= MATCH_THRESHOLD) found.push({ movie: entry.movie, score, popularity: entry.popularity });
  }
  const tier = (score: number) => Math.round(score * 50);
  found.sort((a, b) => tier(b.score) - tier(a.score) || b.popularity - a.popularity
    || a.movie.title.localeCompare(b.movie.title, 'en') || a.movie.id.localeCompare(b.movie.id));
  return found.slice(0, limit).map(({ movie, score }) => ({ movie, score }));
}

/** The single film the player most likely meant, or null if nothing is close enough. */
export function matchTitle(index: TitleIndex, query: string, excludedIds: readonly string[] = []): TitleMatch | null {
  return rankTitles(index, query, excludedIds, 1)[0] ?? null;
}
