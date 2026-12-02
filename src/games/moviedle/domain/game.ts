import type { DailyPuzzle } from './daily';
import type { HintKey } from './hints';

export interface GameProgress {
  readonly puzzleId: string;
  /** Kronolojik: ilk tahmin önce. Ekran bu sırayı tersine çevirir. */
  readonly guessIds: readonly string[];
  readonly hintKeys?: readonly HintKey[];
  readonly revealed?: boolean;
}
export type GuessResult = { readonly ok: true; readonly progress: GameProgress } |
  { readonly ok: false; readonly reason: 'duplicate' | 'completed' | 'wrong-puzzle' };

export function newProgress(puzzle: DailyPuzzle): GameProgress {
  return { puzzleId: puzzle.id, guessIds: [] };
}

export function isCompleted(progress: GameProgress, puzzle: DailyPuzzle): boolean {
  return progress.puzzleId === puzzle.id && (progress.revealed === true || isWon(progress, puzzle));
}

export function isWon(progress: GameProgress, puzzle: DailyPuzzle): boolean {
  return progress.puzzleId === puzzle.id && progress.guessIds.includes(puzzle.movieId);
}

export function revealAnswer(progress: GameProgress, puzzle: DailyPuzzle): GameProgress {
  return progress.puzzleId !== puzzle.id || isCompleted(progress, puzzle) ? progress : { ...progress, revealed: true };
}

export function submitGuess(progress: GameProgress, puzzle: DailyPuzzle, movieId: string): GuessResult {
  if (progress.puzzleId !== puzzle.id) return { ok: false, reason: 'wrong-puzzle' };
  if (isCompleted(progress, puzzle)) return { ok: false, reason: 'completed' };
  if (progress.guessIds.includes(movieId)) return { ok: false, reason: 'duplicate' };
  return { ok: true, progress: { ...progress, guessIds: [...progress.guessIds, movieId] } };
}
