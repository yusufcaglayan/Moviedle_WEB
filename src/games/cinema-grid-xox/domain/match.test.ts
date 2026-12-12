import { describe, expect, it } from 'vitest';
import type { Movie } from '../../../data/movies';
import type { GridBoard } from './board';
import type { Category } from './categories';
import { matchResult, newMatch, passTurn, submitAnswer, type MatchState } from './match';

const film = (id: string, year: number, genres: string[]): Movie => ({
  id, title: `TEST ${id}`, releaseYear: year, imdbRating: null, letterboxdRating: null, runtimeMinutes: 100,
  genres, directors: ['TEST Director'], productionCountries: ['United States'], productionStudios: null,
});
const category = (id: string, test: (movie: Movie) => boolean): Category => ({ id, kind: 'genre', label: { en: id, tr: id }, matches: test });
const rows = [category('r0', (m) => m.genres!.includes('a')), category('r1', (m) => m.genres!.includes('b')), category('r2', (m) => m.genres!.includes('c'))];
const columns = [category('c0', (m) => m.releaseYear! < 1990), category('c1', (m) => m.releaseYear! >= 1990 && m.releaseYear! < 2010), category('c2', (m) => m.releaseYear! >= 2010)];
const board: GridBoard = { rows, columns, solutions: [] };
/** A film that fits cell `index`. */
const fit = (index: number, tag = '') => film(`F${index}${tag}`, [1980, 2000, 2015][index % 3]!, [['a', 'b', 'c'][Math.floor(index / 3)]!]);

function play(state: MatchState, moves: [number, Movie][]): MatchState {
  return moves.reduce((current, [cell, movie]) => {
    const outcome = submitAnswer(current, board, cell, movie);
    if (!outcome.ok) throw new Error(outcome.reason);
    return outcome.state;
  }, state);
}

describe('Cinema Grid match rules', () => {
  it('a correct film claims the square and hands the turn over', () => {
    const outcome = submitAnswer(newMatch(), board, 4, fit(4));
    expect(outcome.ok && outcome.correct).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.state.cells[4]).toEqual({ owner: 'X', movieId: 'F4' });
    expect(outcome.state.turn).toBe('O');
  });

  it('a wrong film leaves the square empty, says which side failed and passes the turn', () => {
    const outcome = submitAnswer(newMatch(), board, 0, fit(1));
    expect(outcome.ok && !outcome.correct).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.state.cells[0]).toBeNull();
    expect(outcome.state.turn).toBe('O');
    expect(outcome.state.history.at(-1)).toMatchObject({ kind: 'miss', failed: ['column'] });
  });

  it('never accepts the same film twice in a match, even after a miss', () => {
    const afterMiss = play(newMatch(), [[0, fit(1)]]);
    expect(submitAnswer(afterMiss, board, 1, fit(1))).toEqual({ ok: false, reason: 'used' });
    const afterClaim = play(newMatch(), [[1, fit(1)]]);
    expect(submitAnswer(afterClaim, board, 1, fit(1, 'b'))).toEqual({ ok: false, reason: 'taken' });
  });

  it('detects rows, columns and diagonals, and stops the match', () => {
    const won = play(newMatch(), [[0, fit(0)], [3, fit(3)], [4, fit(4)], [5, fit(5)], [8, fit(8)]]);
    expect(matchResult(won)).toEqual({ status: 'won', winner: 'X', line: [0, 4, 8] });
    expect(won.turn).toBe('X');
    expect(submitAnswer(won, board, 1, fit(1))).toEqual({ ok: false, reason: 'finished' });
    const column = play(newMatch(), [[1, fit(1)], [0, fit(0)], [4, fit(4)], [2, fit(2)], [7, fit(7)]]);
    expect(matchResult(column)).toMatchObject({ status: 'won', winner: 'X', line: [1, 4, 7] });
  });

  it('declares a draw when the board fills without a line', () => {
    // X: 0 1 5 6 8 · O: 2 3 4 7
    const draw = play(newMatch(), [[0, fit(0)], [2, fit(2)], [1, fit(1)], [3, fit(3)], [5, fit(5)], [4, fit(4)], [6, fit(6)], [7, fit(7)], [8, fit(8)]]);
    expect(matchResult(draw)).toEqual({ status: 'draw' });
  });

  it('lets a stuck player pass', () => {
    const passed = passTurn(newMatch());
    expect(passed.turn).toBe('O');
    expect(passed.history).toEqual([{ kind: 'pass', player: 'X' }]);
  });
});
