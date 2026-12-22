import { describe, expect, it } from 'vitest';
import { movieCatalog } from '../../../data/movies/catalog';
import { imdbRating } from '../../../data/movies/movie';
import { DEFAULT_BOARD_RULES, generateBoard, pairKey } from './board';
import { buildCategories } from './categories';

const categories = buildCategories(movieCatalog);
const byId = new Map(movieCatalog.map((movie) => [movie.id, movie]));
const PEOPLE = new Set(['director', 'actor']);
const CROSSABLE = new Set(['genre']);

describe('Cinema Grid board generation', () => {
  it('builds categories only from complete catalog fields', () => {
    expect(new Set(categories.map((category) => category.kind))).toEqual(new Set(['decade', 'genre', 'director', 'actor', 'language', 'title', 'rating']));
    expect(new Set(categories.map((category) => category.id)).size).toBe(categories.length);
    const horror = categories.find((category) => category.id === 'genre:horror')!;
    expect(horror.matches(byId.get('Q186341')!)).toBe(true); // The Shining
    expect(categories.find((category) => category.id === 'director:Christopher Nolan')!.matches(byId.get('Q25188')!)).toBe(true); // Inception
    expect(categories.find((category) => category.id === 'rating:imdb-7.5')!.matches(byId.get('Q36479')!)).toBe(true); // The Lion King
    for (const id of ['rating:imdb-7.5', 'genre:action']) expect(categories.find((category) => category.id === id)!.matches(byId.get('Q1757288')!)).toBe(true); // Mad Max: Fury Road
    expect(categories.find((category) => category.id === 'rating:imdb-7.5')!.matches({ ...byId.get('Q36479')!, imdbRating: imdbRating(7.5) })).toBe(true);
  });

  it('every square of 500 boards has enough valid, well-known films and no impossible pairing', () => {
    for (let seed = 1; seed <= 500; seed += 1) {
      const board = generateBoard(movieCatalog, categories, seed);
      const all = [...board.rows, ...board.columns];
      expect(new Set(all.map((category) => category.id)).size).toBe(6);
      expect(all.filter((category) => PEOPLE.has(category.kind)).length).toBeLessThanOrEqual(2);
      expect(all.filter((category) => category.kind === 'rating').length).toBeLessThanOrEqual(1);
      for (const row of board.rows) for (const column of board.columns) {
        // e.g. never “UK production × French production” or “1980s × 1990s”
        expect(row.kind === column.kind && !CROSSABLE.has(row.kind), `${row.id} × ${column.id} (seed ${seed})`).toBe(false);
        // language trivia about a person's films is not fair either
        expect(['actor×language', 'director×language'].includes(pairKey(row.kind, column.kind)), `${row.id} × ${column.id} (seed ${seed})`).toBe(false);
      }
      board.solutions.forEach((ids, index) => {
        const row = board.rows[Math.floor(index / 3)]!;
        const column = board.columns[index % 3]!;
        expect(ids.length).toBeGreaterThanOrEqual(DEFAULT_BOARD_RULES.minSolutions);
        expect(ids.filter((id) => DEFAULT_BOARD_RULES.isKnown(byId.get(id)!)).length).toBeGreaterThanOrEqual(DEFAULT_BOARD_RULES.minKnownSolutions);
        for (const id of ids) expect(row.matches(byId.get(id)!) && column.matches(byId.get(id)!)).toBe(true);
      });
    }
  }, 120000);

  it('is repeatable for a seed and varies between seeds', () => {
    const ids = (seed: number) => { const board = generateBoard(movieCatalog, categories, seed); return [...board.rows, ...board.columns].map((category) => category.id).join(); };
    expect(ids(42)).toBe(ids(42));
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map(ids)).size).toBeGreaterThan(6);
  });

  it('refuses to build a board when no category pairing can be solved', () => {
    expect(() => generateBoard(movieCatalog.slice(0, 5), categories, 1, DEFAULT_BOARD_RULES, 20)).toThrow('Could not build a solvable board.');
  });
});
