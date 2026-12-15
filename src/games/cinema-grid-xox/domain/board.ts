import type { Movie } from '../../../data/movies';
import type { Category, CategoryKind } from './categories';

export interface GridBoard {
  readonly rows: readonly Category[];
  readonly columns: readonly Category[];
  /** Valid film IDs for each cell, row-major: index = row * 3 + column. */
  readonly solutions: readonly (readonly string[])[];
}

export interface BoardRules {
  /** Every cell needs at least this many valid films... */
  readonly minSolutions: number;
  /** ...and at least this many of them must be widely known. */
  readonly minKnownSolutions: number;
  readonly isKnown: (movie: Movie) => boolean;
}

export const DEFAULT_BOARD_RULES: BoardRules = {
  minSolutions: 3,
  minKnownSolutions: 4,
  isKnown: (movie) => (movie.popularity?.wikimediaSitelinks ?? 0) >= 60,
};

/**
 * Only genres may cross another category of the same kind ("Comedy × Romance").
 * Two decades, two directors, two languages or two title rules never meet: the
 * only answers would be trivia.
 */
const CROSSABLE_KINDS: ReadonlySet<CategoryKind> = new Set(['genre']);

/**
 * Pairs that only trivia buffs can answer: few players know which of a director's
 * or actor's films are in a language other than English.
 */
const UNFAIR_PAIRS: ReadonlySet<string> = new Set(['actor×language', 'director×language']);
export const pairKey = (a: CategoryKind, b: CategoryKind) => [a, b].sort().join('×');
const PEOPLE: ReadonlySet<CategoryKind> = new Set(['director', 'actor']);

/** Small deterministic PRNG (mulberry32) so a seed always gives the same board. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [copy[index], copy[other]] = [copy[other]!, copy[index]!];
  }
  return copy;
}

/** Random order that gives each kind the same chance, so 120 people do not crowd out 7 decades. */
function balancedOrder(categories: readonly Category[], random: () => number): Category[] {
  const byKind = new Map<CategoryKind, Category[]>();
  for (const category of shuffle(categories, random)) byKind.set(category.kind, [...(byKind.get(category.kind) ?? []), category]);
  const order: Category[] = [];
  while (byKind.size) {
    const kinds = [...byKind.keys()].sort();
    const kind = kinds[Math.floor(random() * kinds.length)]!;
    const queue = byKind.get(kind)!;
    order.push(queue.shift()!);
    if (!queue.length) byKind.delete(kind);
  }
  return order;
}

export function cellSolutions(movies: readonly Movie[], row: Category, column: Category): Movie[] {
  return movies.filter((movie) => row.matches(movie) && column.matches(movie));
}

/**
 * Builds a 3×3 board in which every row/column pair has enough valid films.
 * Category sets are precomputed once, so a board takes a few milliseconds.
 */
export function generateBoard(movies: readonly Movie[], categories: readonly Category[], seed: number, rules: BoardRules = DEFAULT_BOARD_RULES, attempts = 400): GridBoard {
  const random = seededRandom(seed);
  const known = new Set(movies.filter(rules.isKnown).map((movie) => movie.id));
  const members = new Map(categories.map((category) => [category.id, new Set(movies.filter(category.matches).map((movie) => movie.id))]));
  const usable = categories.filter((category) => (members.get(category.id)?.size ?? 0) >= rules.minSolutions * 3);
  const intersection = (a: Category, b: Category) => [...members.get(a.id)!].filter((id) => members.get(b.id)!.has(id));
  const valid = (a: Category, b: Category) => {
    if (a.id === b.id || (a.kind === b.kind && !CROSSABLE_KINDS.has(a.kind)) || UNFAIR_PAIRS.has(pairKey(a.kind, b.kind))) return false;
    const ids = intersection(a, b);
    return ids.length >= rules.minSolutions && ids.filter((id) => known.has(id)).length >= rules.minKnownSolutions;
  };
  const people = (chosen: readonly Category[]) => chosen.filter((category) => PEOPLE.has(category.kind)).length;
  const ratings = (chosen: readonly Category[]) => chosen.filter((category) => category.kind === 'rating').length;
  const fits = (axis: readonly Category[], chosen: readonly Category[], next: Category) =>
    !chosen.some((category) => category.id === next.id)
    && axis.filter((category) => category.kind === next.kind).length < 2
    && (!PEOPLE.has(next.kind) || people(chosen) < 2)
    && (next.kind !== 'rating' || ratings(chosen) < 1);

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const rows: Category[] = [];
    for (const category of balancedOrder(usable, random)) {
      if (rows.length === 3) break;
      if (fits(rows, rows, category)) rows.push(category);
    }
    if (rows.length < 3) continue;
    const columns: Category[] = [];
    for (const category of balancedOrder(usable, random)) {
      if (columns.length === 3) break;
      const chosen = [...rows, ...columns];
      if (fits(columns, chosen, category) && rows.every((row) => valid(row, category))) columns.push(category);
    }
    if (columns.length < 3) continue;
    const solutions = rows.flatMap((row) => columns.map((column) => intersection(row, column)));
    return { rows, columns, solutions };
  }
  throw new Error('Could not build a solvable board.');
}
