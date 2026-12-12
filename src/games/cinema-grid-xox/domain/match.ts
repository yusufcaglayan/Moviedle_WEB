import type { Movie } from '../../../data/movies';
import type { GridBoard } from './board';

export type Player = 'X' | 'O';
export type Cell = { readonly owner: Player; readonly movieId: string } | null;

export type MoveRecord =
  | { readonly kind: 'claim'; readonly player: Player; readonly cell: number; readonly movieId: string }
  | { readonly kind: 'miss'; readonly player: Player; readonly cell: number; readonly movieId: string; readonly failed: readonly ('row' | 'column')[] }
  | { readonly kind: 'pass'; readonly player: Player };

export interface MatchState {
  readonly cells: readonly Cell[];
  readonly turn: Player;
  /** Films named in this match, right or wrong. None can be used again. */
  readonly usedMovieIds: readonly string[];
  readonly history: readonly MoveRecord[];
}

export type MatchResult = { readonly status: 'playing' } | { readonly status: 'won'; readonly winner: Player; readonly line: readonly number[] } | { readonly status: 'draw' };

export type GuessOutcome =
  | { readonly ok: true; readonly state: MatchState; readonly correct: boolean }
  | { readonly ok: false; readonly reason: 'finished' | 'taken' | 'used' | 'invalid-cell' };

export const LINES: readonly (readonly number[])[] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export function newMatch(firstPlayer: Player = 'X'): MatchState {
  return { cells: Array.from({ length: 9 }, () => null), turn: firstPlayer, usedMovieIds: [], history: [] };
}

export const otherPlayer = (player: Player): Player => player === 'X' ? 'O' : 'X';

export function matchResult(state: MatchState): MatchResult {
  for (const line of LINES) {
    const [a, b, c] = line.map((index) => state.cells[index]);
    if (a && b && c && a.owner === b.owner && b.owner === c.owner) return { status: 'won', winner: a.owner, line };
  }
  return state.cells.every((cell) => cell !== null) ? { status: 'draw' } : { status: 'playing' };
}

/** A correct film claims the cell; a wrong one passes the turn. Either way the film is used up. */
export function submitAnswer(state: MatchState, board: GridBoard, cell: number, movie: Movie): GuessOutcome {
  if (matchResult(state).status !== 'playing') return { ok: false, reason: 'finished' };
  if (!Number.isInteger(cell) || cell < 0 || cell > 8) return { ok: false, reason: 'invalid-cell' };
  if (state.cells[cell] !== null) return { ok: false, reason: 'taken' };
  if (state.usedMovieIds.includes(movie.id)) return { ok: false, reason: 'used' };
  const row = board.rows[Math.floor(cell / 3)]!;
  const column = board.columns[cell % 3]!;
  const failed = [...(row.matches(movie) ? [] : ['row' as const]), ...(column.matches(movie) ? [] : ['column' as const])];
  const usedMovieIds = [...state.usedMovieIds, movie.id];
  if (failed.length) {
    return { ok: true, correct: false, state: { ...state, usedMovieIds, turn: otherPlayer(state.turn), history: [...state.history, { kind: 'miss', player: state.turn, cell, movieId: movie.id, failed }] } };
  }
  const cells = state.cells.map((current, index) => index === cell ? { owner: state.turn, movieId: movie.id } : current);
  const next: MatchState = { cells, usedMovieIds, turn: state.turn, history: [...state.history, { kind: 'claim', player: state.turn, cell, movieId: movie.id }] };
  return { ok: true, correct: true, state: matchResult(next).status === 'playing' ? { ...next, turn: otherPlayer(state.turn) } : next };
}

/** Lets a stuck player hand the turn over. */
export function passTurn(state: MatchState): MatchState {
  if (matchResult(state).status !== 'playing') return state;
  return { ...state, turn: otherPlayer(state.turn), history: [...state.history, { kind: 'pass', player: state.turn }] };
}
