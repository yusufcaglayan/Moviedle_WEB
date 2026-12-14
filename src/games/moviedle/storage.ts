import type { DailyPuzzle } from './domain/daily';
import { newProgress, submitGuess, type GameProgress } from './domain/game';
import { HINT_KEYS, type HintKey } from './domain/hints';

export type ProgressStorage = Pick<Storage, 'getItem' | 'setItem'>;
export function storageKey(puzzle: DailyPuzzle): string {
  return `guessit:moviedle:v1:${puzzle.id}`;
}

export function loadProgress(storage: ProgressStorage | null, puzzle: DailyPuzzle): GameProgress {
  const empty = newProgress(puzzle);
  try {
    const raw = storage?.getItem(storageKey(puzzle));
    if (!raw) return empty;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return empty;
    const data = value as Record<string, unknown>;
    if (data.version !== 1 || data.puzzleId !== puzzle.id || !Array.isArray(data.guessIds)) return empty;
    let progress = empty;
    for (const id of data.guessIds) {
      if (typeof id !== 'string' || !id.trim()) return empty;
      const result = submitGuess(progress, puzzle, id);
      if (!result.ok) return empty;
      progress = result.progress;
    }
    // Tamamlanma durumu kayıttan alınmaz, film ID'lerinden yeniden hesaplanır.
    // Saved before the country clue became the language clue.
    const hints = Array.isArray(data.hintKeys) ? data.hintKeys.map((key) => key === 'productionCountries' ? 'originalLanguages' : key) : data.hintKeys;
    if (Array.isArray(hints) && hints.length > 0 && hints.length <= HINT_KEYS.length && hints[0] === 'actor' && new Set(hints).size === hints.length && hints.every((key) => HINT_KEYS.includes(key))) {
      progress = { ...progress, hintKeys: hints as HintKey[] };
    }
    return data.revealed === true ? { ...progress, revealed: true } : progress;
  } catch {
    return empty;
  }
}

export function saveProgress(storage: ProgressStorage | null, puzzle: DailyPuzzle, progress: GameProgress): boolean {
  try {
    if (!storage || progress.puzzleId !== puzzle.id) return false;
    storage.setItem(storageKey(puzzle), JSON.stringify({ version: 1, ...progress }));
    return true;
  } catch {
    return false;
  }
}
