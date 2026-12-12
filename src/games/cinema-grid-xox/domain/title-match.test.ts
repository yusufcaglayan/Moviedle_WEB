import { describe, expect, it } from 'vitest';
import { movieCatalog } from '../../../data/movies/catalog';
import { buildTitleIndex, matchTitle } from './title-match';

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
});
