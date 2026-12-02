import type { Movie, MovieRepository } from '../../data/movies';
import type { DailyPuzzle } from './domain/daily';
import { newProgress, type GameProgress } from './domain/game';
import { loadProgress, type ProgressStorage } from './storage';

export interface GameSession {
  readonly target: Movie;
  readonly progress: GameProgress;
  readonly guesses: readonly Movie[];
}

export async function loadSession(repository: MovieRepository, storage: ProgressStorage | null, puzzle: DailyPuzzle): Promise<GameSession> {
  const target = await repository.findById(puzzle.movieId);
  if (!target) throw new Error('Bugünün filmi katalogda bulunamadı.');
  const progress = loadProgress(storage, puzzle);
  const found = await Promise.all(progress.guessIds.map((id) => repository.findById(id)));
  const guesses = found.filter((movie): movie is Movie => movie !== null);
  if (guesses.length !== found.length) return { target, progress: newProgress(puzzle), guesses: [] };
  return { target, progress, guesses };
}

export function browserStorage(): ProgressStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
