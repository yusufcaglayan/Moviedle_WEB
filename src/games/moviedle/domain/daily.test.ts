import { describe, expect, it } from 'vitest';
import { syntheticPuzzle } from '../test-fixtures';
import { dayKey, formatCountdown, getDailyPuzzle, millisecondsToNextPuzzle } from './daily';

const nextPuzzle = { ...syntheticPuzzle, id: 'next-puzzle', date: '2026-11-06', movieId: 'test-b' };
const manifest = { [syntheticPuzzle.date]: syntheticPuzzle, [nextPuzzle.date]: nextPuzzle };

describe('UTC günlük bulmaca', () => {
  it('aynı anı gösteren farklı saat dilimleri aynı kalıcı ID verir', () => {
    expect(getDailyPuzzle(new Date('2026-11-05T12:00:00Z'), manifest)?.id).toBe(syntheticPuzzle.id);
    expect(getDailyPuzzle(new Date('2026-11-05T15:00:00+03:00'), manifest)?.id).toBe(syntheticPuzzle.id);
  });

  it('tam UTC gece yarısında yeni bulmacaya geçer', () => {
    const before = new Date('2026-11-05T23:59:59.999Z');
    expect(getDailyPuzzle(before, manifest)).toBe(syntheticPuzzle);
    expect(millisecondsToNextPuzzle(before)).toBe(1);
    const midnight = new Date(before.getTime() + 1);
    expect(getDailyPuzzle(midnight, manifest)).toBe(nextPuzzle);
    expect(millisecondsToNextPuzzle(midnight)).toBe(86400000);
    expect(dayKey(new Date('2026-11-06T02:59:59+03:00'))).toBe('2026-11-05');
  });

  it('manifest dışında tahmini bir film üretmez', () => {
    expect(getDailyPuzzle(new Date('2030-01-01T00:00:00Z'), manifest)).toBeNull();
  });

  it('sayacı negatif olmadan ve sıfır dolgulu biçimler', () => {
    expect(formatCountdown(3661000)).toBe('01:01:01');
    expect(formatCountdown(1)).toBe('00:00:01');
    expect(formatCountdown(-1)).toBe('00:00:00');
  });
});
