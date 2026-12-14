import { describe, expect, it } from 'vitest';
import { syntheticPuzzle as puzzle } from './test-fixtures';
import { loadProgress, saveProgress, storageKey, type ProgressStorage } from './storage';

function memoryStorage(): ProgressStorage {
  const values = new Map<string, string>();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); } };
}

describe('localStorage güvenli saklama', () => {
  it('persists hint order and a revealed ending separately from a win', () => {
    const storage = memoryStorage();
    const progress = { puzzleId: puzzle.id, guessIds: ['wrong'], hintKeys: ['actor', 'releaseYear'] as const, revealed: true };
    expect(saveProgress(storage, puzzle, progress)).toBe(true);
    expect(loadProgress(storage, puzzle)).toEqual(progress);
    expect(loadProgress(storage, { ...puzzle, id: 'other-day' }).hintKeys).toBeUndefined();
  });
  it('reads a country hint saved before the language clue as the language hint', () => {
    const storage = memoryStorage();
    storage.setItem(storageKey(puzzle), JSON.stringify({ version: 1, puzzleId: puzzle.id, guessIds: ['wrong'], hintKeys: ['actor', 'productionCountries'] }));
    expect(loadProgress(storage, puzzle).hintKeys).toEqual(['actor', 'originalLanguages']);
  });
  it('ignores malformed hint data while preserving valid guesses', () => {
    const storage = memoryStorage();
    storage.setItem(storageKey(puzzle), JSON.stringify({ version: 1, puzzleId: puzzle.id, guessIds: ['wrong'], hintKeys: ['directors', 'unknown'], revealed: 'true' }));
    expect(loadProgress(storage, puzzle)).toEqual({ puzzleId: puzzle.id, guessIds: ['wrong'] });
  });
  it('tahminleri sürümlü ve güne özel anahtarla geri yükler', () => {
    const storage = memoryStorage();
    const progress = { puzzleId: puzzle.id, guessIds: ['wrong', puzzle.movieId] };
    expect(saveProgress(storage, puzzle, progress)).toBe(true);
    expect(loadProgress(storage, puzzle)).toEqual(progress);
    const next = { ...puzzle, id: 'next', date: '2026-11-06' };
    expect(loadProgress(storage, next).guessIds).toEqual([]);
  });

  it.each([
    'bad json', 'null', '[]', '42', '{}',
    JSON.stringify({ version: 99, puzzleId: puzzle.id, guessIds: [] }),
    JSON.stringify({ version: 1, puzzleId: 'wrong-day', guessIds: [] }),
    JSON.stringify({ version: 1, puzzleId: puzzle.id, guessIds: 'wrong-type' }),
    JSON.stringify({ version: 1, puzzleId: puzzle.id, guessIds: [42] }),
    JSON.stringify({ version: 1, puzzleId: puzzle.id, guessIds: [''] }),
    JSON.stringify({ version: 1, puzzleId: puzzle.id, guessIds: ['same', 'same'] }),
    JSON.stringify({ version: 1, puzzleId: puzzle.id, guessIds: [puzzle.movieId, 'after-win'] }),
  ])('bozuk veri güvenle sıfırlanır: %s', (raw) => {
    const storage = memoryStorage();
    storage.setItem(storageKey(puzzle), raw);
    expect(loadProgress(storage, puzzle)).toEqual({ puzzleId: puzzle.id, guessIds: [] });
  });

  it('depolama engellenirse veya kota dolarsa çökmez', () => {
    const blocked: ProgressStorage = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('quota'); } };
    expect(loadProgress(blocked, puzzle).guessIds).toEqual([]);
    expect(saveProgress(blocked, puzzle, { puzzleId: puzzle.id, guessIds: [] })).toBe(false);
    expect(loadProgress(null, puzzle).guessIds).toEqual([]);
    expect(saveProgress(null, puzzle, { puzzleId: puzzle.id, guessIds: [] })).toBe(false);
  });
});
