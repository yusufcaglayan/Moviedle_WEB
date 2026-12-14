import type { Movie } from '../../../data/movies';
import { compareMovies, type ComparedField } from './comparison';

export const HINT_KEYS = ['actor', 'releaseYear', 'genres', 'directors', 'runtimeMinutes', 'originalLanguages', 'productionStudios'] as const;
export type HintKey = (typeof HINT_KEYS)[number];
export const MAX_HINTS = 3;
export interface Hint { readonly key: HintKey; readonly value: string | number | readonly string[] }

export function hintForKey(target: Movie, key: HintKey): Hint | null {
  const value = key === 'actor' ? target.castHints?.[0] : key === 'originalLanguages' ? target.originalLanguages : target[key];
  if (value === null || value === undefined || (Array.isArray(value) && !value.length)) return null;
  return { key, value };
}

/** Actor first; then only a field not already matched by any guess or revealed. */
export function nextHint(target: Movie, guesses: readonly Movie[], used: readonly HintKey[]): Hint | null {
  if (used.length >= MAX_HINTS) return null;
  if (!used.includes('actor')) return hintForKey(target, 'actor');
  return HINT_KEYS.slice(1).map((key) => {
    if (used.includes(key)) return null;
    if (guesses.some((guess) => compareMovies(guess, target)[key as ComparedField].status === 'correct')) return null;
    return hintForKey(target, key);
  }).find((hint) => hint !== null) ?? null;
}
