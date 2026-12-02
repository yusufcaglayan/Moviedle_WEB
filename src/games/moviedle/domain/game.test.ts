import { describe, expect, it } from 'vitest';
import { syntheticPuzzle as puzzle } from '../test-fixtures';
import { isCompleted, isWon, newProgress, revealAnswer, submitGuess } from './game';

describe('tahmin kuralları', () => {
  it('revealing the answer ends the session without granting a win or adding a guess', () => {
    const progress = revealAnswer({ ...newProgress(puzzle), hintKeys: ['actor'] }, puzzle);
    expect(isCompleted(progress, puzzle)).toBe(true);
    expect(isWon(progress, puzzle)).toBe(false);
    expect(progress.guessIds).toEqual([]);
    expect(progress.hintKeys).toEqual(['actor']);
    expect(submitGuess(progress, puzzle, puzzle.movieId)).toEqual({ ok: false, reason: 'completed' });
  });
  it('keeps hints when a new guess is added and ignores reveal actions from another day', () => {
    const progress = { ...newProgress(puzzle), hintKeys: ['actor' as const] };
    const result = submitGuess(progress, puzzle, 'wrong');
    expect(result.ok && result.progress.hintKeys).toEqual(['actor']);
    expect(revealAnswer({ ...progress, puzzleId: 'previous-day' }, puzzle).revealed).toBeUndefined();
  });
  it('aynı filmin ikinci kez tahmin edilmesini engeller', () => {
    const progress = { puzzleId: puzzle.id, guessIds: ['wrong'] };
    expect(submitGuess(progress, puzzle, 'wrong')).toEqual({ ok: false, reason: 'duplicate' });
    expect(progress.guessIds).toEqual(['wrong']);
  });

  it('doğru tahminle tamamlanır ve sonraki tahminleri kabul etmez', () => {
    const result = submitGuess(newProgress(puzzle), puzzle, puzzle.movieId);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('Tahmin kabul edilmedi');
    expect(isCompleted(result.progress, puzzle)).toBe(true);
    expect(submitGuess(result.progress, puzzle, 'another')).toEqual({ ok: false, reason: 'completed' });
  });

  it('sabit bir tahmin üst sınırı yoktur ve kronolojik sırayı korur', () => {
    let progress = newProgress(puzzle);
    for (let index = 0; index < 200; index++) {
      const result = submitGuess(progress, puzzle, `wrong-${index}`);
      if (!result.ok) throw new Error('Beklenmeyen tahmin sınırı');
      progress = result.progress;
    }
    expect(progress.guessIds).toHaveLength(200);
    expect(progress.guessIds[0]).toBe('wrong-0');
    expect(progress.guessIds.at(-1)).toBe('wrong-199');
  });

  it('başka günün ilerlemesini reddeder', () => {
    const progress = { puzzleId: 'previous-day', guessIds: [puzzle.movieId] };
    expect(isCompleted(progress, puzzle)).toBe(false);
    expect(submitGuess(progress, puzzle, 'other')).toEqual({ ok: false, reason: 'wrong-puzzle' });
  });
});
