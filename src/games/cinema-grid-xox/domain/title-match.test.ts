import { describe, expect, it } from 'vitest';
import { movieCatalog } from '../../../data/movies/catalog';
import { buildTitleIndex, matchTitle, rankTitles } from './title-match';

const index = buildTitleIndex(movieCatalog);
const titleFor = (query: string, excluded: readonly string[] = []) => matchTitle(index, query, excluded)?.movie.title ?? null;

describe('FilmTacToe title matching', () => {
  it('understands typos and missing letters', () => {
    expect(titleFor('the mtrx')).toBe('The Matrix');
    expect(titleFor('the matirx')).toBe('The Matrix');
    expect(titleFor('interstelar')).toBe('Interstellar');
    expect(titleFor('godfather')).toBe('The Godfather');
    expect(titleFor('Pulp fiktion')).toBe('Pulp Fiction');
  });

  it('prefers the title typed exactly over a better-known near miss', () => {
    expect(titleFor('Aliens')).toBe('Aliens');
    expect(titleFor('Alien')).toBe('Alien');
  });

  it('finds a film from part of its title', () => {
    expect(titleFor('lord of the rings')).toMatch(/^The Lord of the Rings/);
    expect(titleFor('return of the king')).toBe('The Lord of the Rings: The Return of the King');
    expect(titleFor('prisoner of azkaban')).toBe('Harry Potter and the Prisoner of Azkaban');
    expect(titleFor('pirates caribbean')).toMatch(/^Pirates of the Caribbean/);
    expect(titleFor('infinity war')).toBe('Avengers: Infinity War');
    expect(titleFor('unchained')).toBe('Django Unchained');
    expect(titleFor('django')).toBe('Django');
  });

  it('reads sequel numbers however they are written', () => {
    expect(titleFor('godfather 2')).toBe('The Godfather Part II');
    expect(titleFor('godfather part ii')).toBe('The Godfather Part II');
    expect(titleFor('rocky 2')).toBe('Rocky II');
    expect(titleFor('john wick 4')).toBe('John Wick: Chapter 4');
    expect(titleFor('dune 2')).toBe('Dune: Part Two');
    expect(titleFor('harry potter 3')).toBeNull();
  });

  it('copes with spacing, swapped letters and Turkish titles', () => {
    expect(titleFor('fightclub')).toBe('Fight Club');
    expect(titleFor('spiderman')).toBe('Spider-Man');
    expect(titleFor('godfahter')).toBe('The Godfather');
    expect(titleFor('esaretin bedli')).toBe('The Shawshank Redemption');
    expect(titleFor('kara sovalye')).toBe('The Dark Knight');
    expect(titleFor('dövüş kulübü')).toBe('Fight Club');
  });

  it('finds animated films by their usual spelling', () => {
    expect(titleFor('walle')).toBe('WALL-E');
    expect(titleFor('the incredibles')).toBe('The Incredibles');
    expect(titleFor('frozen')).toBe('Frozen');
    expect(titleFor('cars')).toBe('Cars');
    expect(titleFor('spirited away')).toBe('Spirited Away');
  });

  it('does not guess a different film for one that is not in the catalog', () => {
    expect(titleFor('the wall street shuffle')).toBeNull();
    expect(titleFor('starship wars')).toBeNull();
    expect(titleFor('harry potter 9')).toBeNull();
  });

  it('accepts the main words of a long title', () => {
    expect(titleFor('harry potter philosopher stone')).toMatch(/^Harry Potter and the Philosopher/);
  });

  it('does not reveal a film for a vague query', () => {
    expect(titleFor('the')).toBeNull();
    expect(titleFor('a')).toBeNull();
    expect(titleFor('star')).toBeNull();
  });

  it('skips films already used in the match', () => {
    const matrix = matchTitle(index, 'the matrix')!.movie;
    expect(titleFor('the matrix', [matrix.id])).not.toBe('The Matrix');
  });

  it('keeps trilogy choices even when the franchise has an exact standalone title', () => {
    const titles = rankTitles(index, 'lord of the rings', [], 6).map(({ movie }) => movie.title);
    expect(titles).toContain('The Lord of the Rings');
    expect(titles).toContain('The Lord of the Rings: The Fellowship of the Ring');
    expect(titles).toContain('The Lord of the Rings: The Two Towers');
    expect(titles).toContain('The Lord of the Rings: The Return of the King');
  });

  it('suggests distinctive incomplete words without requiring the whole title', () => {
    expect(titleFor('interst')).toBe('Interstellar');
    expect(titleFor('incep')).toBe('Inception');
    expect(rankTitles(index, 'prisoner of azka').map(({ movie }) => movie.title)).toContain('Harry Potter and the Prisoner of Azkaban');
    expect(rankTitles(index, '   ')).toEqual([]);
    expect(rankTitles(index, 'zzzxxyy')).toEqual([]);
  });

  it('ranks exact titles ahead of sequels and similar prefixes in a dropdown', () => {
    expect(rankTitles(index, 'Alien')[0]?.movie.title).toBe('Alien');
    expect(rankTitles(index, 'Aliens')[0]?.movie.title).toBe('Aliens');
    expect(rankTitles(index, 'godfather 2')[0]?.movie.title).toBe('The Godfather Part II');
    expect(rankTitles(index, 'harry potter 9')).toEqual([]);
  });

  it('never reoffers used IDs and respects the dropdown result limit', () => {
    const all = rankTitles(index, 'lord of the rings', [], 10);
    const used = all.slice(0, 2).map(({ movie }) => movie.id);
    const results = rankTitles(index, 'lord of the rings', used, 3);
    expect(results.length).toBeLessThanOrEqual(3);
    expect(results.some(({ movie }) => used.includes(movie.id))).toBe(false);
    expect(new Set(results.map(({ movie }) => movie.id)).size).toBe(results.length);
  });

  it('normalizes case and punctuation and keeps tied rankings independent of catalog order', () => {
    expect(titleFor('  SPIDER—MAN!!  ')).toBe('Spider-Man');
    expect(titleFor('DÖVÜŞ KULÜBÜ')).toBe('Fight Club');
    const template = movieCatalog[0]!;
    const tied = buildTitleIndex([
      { ...template, id: 'TEST-B', title: 'Test Sequel', englishTitle: null, originalTitle: null, aliases: [], popularity: { wikimediaSitelinks: 1 } },
      { ...template, id: 'TEST-A', title: 'Test Sequel', englishTitle: null, originalTitle: null, aliases: [], popularity: { wikimediaSitelinks: 1 } },
    ]);
    expect(rankTitles(tied, 'test sequel').map(({ movie }) => movie.id)).toEqual(['TEST-A', 'TEST-B']);
    expect(rankTitles([...tied].reverse(), 'test sequel').map(({ movie }) => movie.id)).toEqual(['TEST-A', 'TEST-B']);
  });
});
