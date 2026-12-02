import { describe, expect, it } from 'vitest';
import { dailyAnswerPool, movieCatalog } from '../../data/movies/catalog';
import history from './daily-manifest-history.json';
import { isDailyAnswer } from '../../data/movies/pools';
import manifest from './daily-manifest.json';
import { getDailyPuzzle } from './domain/daily';

describe('yayımlanmış günlük manifest', () => {
  it('tüm tarihler ve ID değerleri benzersizdir; eşlemeler katalogda vardır', () => {
    const dates = Object.keys(manifest);
    const entries = Object.values(manifest);
    const ids = new Set(movieCatalog.map((movie) => movie.id));
    expect(dates.length).toBe((Date.parse('2030-01-01') - Date.parse('2026-11-01')) / 86400000);
    expect(new Set(entries.map((entry) => entry.id)).size).toBe(entries.length);
    for (const [date, puzzle] of Object.entries(manifest)) {
      expect(puzzle.date).toBe(date);
      expect(ids.has(puzzle.movieId)).toBe(true);
    }
    // Arada gün atlanmadığını da doğrula.
    for (let time = Date.parse('2026-11-01T00:00:00Z'); time < Date.parse('2030-01-01T00:00:00Z'); time += 86400000) {
      expect(getDailyPuzzle(new Date(time), manifest)).not.toBeNull();
    }
  });

  it('sabit tarih-film eşlemesi yeniden sıralama veya katalog genişlemesiyle hesaplanmaz', () => {
    expect(getDailyPuzzle(new Date('2026-11-05T00:00:00Z'), manifest)).toEqual({ id: 'moviedle-2026-11-05', date: '2026-11-05', movieId: 'Q1367548' });
    for (const [date, puzzle] of Object.entries(history)) expect(manifest[date as keyof typeof manifest]).toEqual(puzzle);
    expect(getDailyPuzzle(new Date('2030-01-01T00:00:00Z'), manifest)).toBeNull();
  });

  it('future answers qualify and do not repeat within 180 days', () => {
    const pool = new Set(dailyAnswerPool.map((movie) => movie.id));
    expect(dailyAnswerPool.every((movie) => isDailyAnswer(movie))).toBe(true);
    const entries = Object.values(manifest);
    entries.forEach((puzzle, index) => {
      if (puzzle.date <= '2026-11-05') return;
      expect(pool.has(puzzle.movieId)).toBe(true);
      expect(entries.slice(Math.max(0, index - 180), index).some((previous) => previous.movieId === puzzle.movieId)).toBe(false);
      expect(getDailyPuzzle(new Date(`${puzzle.date}T23:59:59Z`), manifest)).toEqual(puzzle);
    });
  });
});
