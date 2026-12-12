import { describe, expect, it } from 'vitest';
import { dailyAnswerPool, movieCatalog } from '../../data/movies/catalog';
import history from './daily-manifest-history.json';
import { isDailyAnswer } from '../../data/movies/pools';
import manifest from './daily-manifest.json';
import { getDailyPuzzle } from './domain/daily';

const entries = Object.values(manifest);
const frozenThrough = Object.keys(history).sort().at(-1)!;
const future = entries.filter((puzzle) => puzzle.date > frozenThrough);

describe('yayımlanmış günlük manifest', () => {
  it('tüm tarihler ve ID değerleri benzersizdir; eşlemeler katalogda vardır', () => {
    const dates = Object.keys(manifest);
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

  it('geçmiş ve bugünkü bulmacalar değişmez', () => {
    expect(getDailyPuzzle(new Date('2026-11-05T00:00:00Z'), manifest)).toEqual({ id: 'moviedle-2026-11-05', date: '2026-11-05', movieId: 'Q1367548' });
    expect(frozenThrough >= '2026-12-03').toBe(true);
    expect(Object.keys(history)).toHaveLength((Date.parse(`${frozenThrough}T00:00:00Z`) - Date.parse('2026-11-01T00:00:00Z')) / 86400000 + 1);
    for (const [date, puzzle] of Object.entries(history)) expect(manifest[date as keyof typeof manifest]).toEqual(puzzle);
    expect(getDailyPuzzle(new Date('2030-01-01T00:00:00Z'), manifest)).toBeNull();
  });

  it('gelecek cevaplar havuzdandır ve 180 gün içinde tekrar etmez', () => {
    const pool = new Set(dailyAnswerPool.map((movie) => movie.id));
    expect(dailyAnswerPool.every((movie) => isDailyAnswer(movie))).toBe(true);
    entries.forEach((puzzle, index) => {
      if (puzzle.date <= frozenThrough) return;
      expect(pool.has(puzzle.movieId)).toBe(true);
      expect(entries.slice(Math.max(0, index - 180), index).some((previous) => previous.movieId === puzzle.movieId)).toBe(false);
    });
  });

  it('deste: her havuz filmi, hiçbir film tekrar etmeden önce bir kez gelir', () => {
    const publishedInCycle = new Set(Object.values(history).map((puzzle) => puzzle.movieId).filter((id) => dailyAnswerPool.some((movie) => movie.id === id)));
    const firstCycle = future.slice(0, dailyAnswerPool.length - publishedInCycle.size).map((puzzle) => puzzle.movieId);
    expect(new Set(firstCycle).size).toBe(firstCycle.length);
    expect(new Set([...firstCycle, ...publishedInCycle])).toEqual(new Set(dailyAnswerPool.map((movie) => movie.id)));
    const secondCycle = future.slice(firstCycle.length, firstCycle.length + dailyAnswerPool.length).map((puzzle) => puzzle.movieId);
    expect(new Set(secondCycle).size).toBe(dailyAnswerPool.length);
  });

  it('The Odyssey, Project Hail Mary ve Obsession yakın tarihte cevap olur', () => {
    for (const id of ['Q131547207', 'Q107105860', 'Q136163067']) {
      const index = future.findIndex((puzzle) => puzzle.movieId === id);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(60);
    }
  });
});
