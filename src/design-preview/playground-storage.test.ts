import { describe, expect, it } from 'vitest';
import { createPlaygroundStorage } from './playground-storage';
import { loadProgress, saveProgress, storageKey } from '../games/moviedle/storage';
import { syntheticPuzzle } from '../games/moviedle/test-fixtures';

describe('isolated playground storage', () => {
  it('resets guesses, hints and revealed status without modifying the daily game', () => {
    const values = new Map<string, string>();
    const daily = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
    const dailyProgress = { puzzleId: syntheticPuzzle.id, guessIds: ['daily-guess'], hintKeys: ['actor' as const], revealed: true };
    saveProgress(daily, syntheticPuzzle, dailyProgress);
    const originalDaily = daily.getItem(storageKey(syntheticPuzzle));
    const sandbox = createPlaygroundStorage(daily);
    expect(loadProgress(sandbox, syntheticPuzzle).guessIds).toEqual([]);
    saveProgress(sandbox, syntheticPuzzle, { ...dailyProgress, guessIds: ['sandbox-guess'] });
    expect(loadProgress(sandbox, syntheticPuzzle).revealed).toBe(true);
    sandbox.setItem(storageKey(syntheticPuzzle), '');
    expect(loadProgress(sandbox, syntheticPuzzle)).toEqual({ puzzleId: syntheticPuzzle.id, guessIds: [] });
    expect(daily.getItem(storageKey(syntheticPuzzle))).toBe(originalDaily);
  });
  it('supports a resettable in-memory session when browser storage is unavailable', () => {
    const sandbox = createPlaygroundStorage(null);
    saveProgress(sandbox, syntheticPuzzle, { puzzleId: syntheticPuzzle.id, guessIds: ['wrong'] });
    expect(loadProgress(sandbox, syntheticPuzzle).guessIds).toEqual(['wrong']);
    sandbox.setItem(storageKey(syntheticPuzzle), '');
    expect(loadProgress(sandbox, syntheticPuzzle).guessIds).toEqual([]);
  });
  it('keeps test reset usable when browser storage throws', () => {
    const sandbox = createPlaygroundStorage({ getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('quota'); } });
    saveProgress(sandbox, syntheticPuzzle, { puzzleId: syntheticPuzzle.id, guessIds: [], revealed: true });
    expect(loadProgress(sandbox, syntheticPuzzle).revealed).toBe(true);
    sandbox.setItem(storageKey(syntheticPuzzle), '');
    expect(loadProgress(sandbox, syntheticPuzzle).revealed).toBeUndefined();
  });
});
