import { describe, expect, it } from 'vitest';
import { extendSchedule, type DeckFilm } from './deck-schedule';

const films = (count: number, fresh: readonly string[] = []): DeckFilm[] =>
  Array.from({ length: count }, (_, index) => ({ id: `F${index}`, fresh: fresh.includes(`F${index}`) }));
const options = { minGapDays: 3, freshEveryDays: 2, seed: 'test' };

describe('deck schedule', () => {
  it('deals every film once before any film repeats', () => {
    const pool = films(8);
    const days = extendSchedule([], pool, 24, options);
    for (let start = 0; start < 24; start += 8) {
      expect(new Set(days.slice(start, start + 8))).toEqual(new Set(pool.map((film) => film.id)));
    }
  });

  it('keeps a minimum gap across the start of a new cycle', () => {
    const days = extendSchedule([], films(8), 40, options);
    days.forEach((id, index) => expect(days.slice(Math.max(0, index - options.minGapDays), index)).not.toContain(id));
  });

  it('is deterministic and continues the current cycle from published days', () => {
    const pool = films(6);
    const full = extendSchedule([], pool, 12, options);
    expect(extendSchedule([], pool, 12, options)).toEqual(full);
    expect(extendSchedule(full.slice(0, 4), pool, 8, options)).toEqual(full.slice(4));
  });

  it('does not deal a published film again before the rest of the pool', () => {
    const pool = films(6);
    const days = extendSchedule(['F0', 'F1', 'GONE'], pool, 4, options);
    expect(new Set(days)).toEqual(new Set(['F2', 'F3', 'F4', 'F5']));
  });

  it('brings never-shown fresh films in early, most popular first, at a fixed cadence', () => {
    const pool = films(20, ['F15', 'F3', 'F9']);
    const days = extendSchedule([], pool, 20, options);
    expect(days[0]).toBe('F3');
    expect(days[2]).toBe('F9');
    expect(days[4]).toBe('F15');
    expect(new Set(days).size).toBe(20);
  });

  it('treats a fresh film that already appeared as an ordinary film', () => {
    const days = extendSchedule(['F3'], films(10, ['F3']), 9, options);
    expect(days).not.toContain('F3');
  });
});
