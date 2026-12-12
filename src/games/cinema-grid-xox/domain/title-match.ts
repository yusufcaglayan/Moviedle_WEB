import type { Movie } from '../../../data/movies';
import { normalizeTitle } from '../../../data/movies/local-movie-repository';

/**
 * Typo-tolerant title matching for FilmTacToe. Instead of a browsable list of
 * suggestions (which lets players fish for answers), the player types a title
 * and we resolve it to the single film they most likely meant: "the mtrx" →
 * The Matrix. A query has to cover most of a title, so "the" alone matches nothing.
 */

export interface TitleIndexEntry {
  readonly movie: Movie;
  readonly names: readonly string[];
  readonly popularity: number;
}

export type TitleIndex = readonly TitleIndexEntry[];

/** Below this score the query is treated as "no film recognised". */
export const MATCH_THRESHOLD = 0.6;

export function buildTitleIndex(movies: readonly Movie[]): TitleIndex {
  return movies.map((movie) => ({
    movie,
    names: [...new Set([movie.title, ...(movie.englishTitle ? [movie.englishTitle] : []), ...(movie.aliases ?? [])].map(normalizeTitle).filter(Boolean))],
    popularity: movie.popularity?.wikimediaSitelinks ?? 0,
  }));
}

function levenshtein(a: string, b: string, limit = Infinity): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    let best = i;
    for (let j = 1; j <= b.length; j += 1) {
      const value = Math.min(previous[j]! + 1, current[j - 1]! + 1, previous[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      current.push(value);
      if (value < best) best = value;
    }
    if (best > limit) return limit + 1;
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

const tokenTolerance = (token: string) => token.length >= 7 ? 2 : token.length >= 4 ? 1 : 0;

/** Share of the title's letters covered by query words, each allowed a small typo. */
function tokenScore(queryTokens: readonly string[], name: string): number {
  const nameTokens = name.split(' ');
  const used = new Set<number>();
  let matchedQuery = 0;
  let covered = 0;
  for (const token of queryTokens) {
    const index = nameTokens.findIndex((candidate, position) => !used.has(position) && levenshtein(token, candidate, tokenTolerance(candidate)) <= tokenTolerance(candidate));
    if (index === -1) continue;
    used.add(index);
    matchedQuery += 1;
    covered += nameTokens[index]!.length;
  }
  if (!matchedQuery) return 0;
  const total = nameTokens.reduce((sum, token) => sum + token.length, 0);
  return (matchedQuery / queryTokens.length) * (covered / total);
}

function scoreName(query: string, queryTokens: readonly string[], name: string): number {
  // Very short titles (Up, Her, Tár) must be typed exactly, or every short query would hit one.
  if (name.replace(/ /g, '').length <= 4) return query === name ? 1 : 0;
  const whole = similarity(query, name);
  // "godfather" for "the godfather": a leading article is easy to forget.
  const withoutArticle = name.startsWith('the ') ? similarity(query, name.slice(4)) * 0.98 : 0;
  return Math.max(whole, withoutArticle, tokenScore(queryTokens, name));
}

export interface TitleMatch {
  readonly movie: Movie;
  readonly score: number;
}

/** The single film the player most likely meant, or null if nothing is close enough. */
export function matchTitle(index: TitleIndex, query: string, excludedIds: readonly string[] = []): TitleMatch | null {
  const normalized = normalizeTitle(query);
  if (normalized.replace(/ /g, '').length < 2) return null;
  const queryTokens = normalized.split(' ');
  const excluded = new Set(excludedIds);
  let best: TitleMatch | null = null;
  let bestPopularity = -1;
  for (const entry of index) {
    if (excluded.has(entry.movie.id)) continue;
    let score = 0;
    for (const name of entry.names) score = Math.max(score, scoreName(normalized, queryTokens, name));
    if (score < MATCH_THRESHOLD) continue;
    // Near-equal scores go to the better-known film (The Matrix over The Matrix Reloaded).
    if (!best || score > best.score + 0.02 || (score > best.score - 0.02 && entry.popularity > bestPopularity)) {
      best = { movie: entry.movie, score };
      bestPopularity = entry.popularity;
    }
  }
  return best;
}
