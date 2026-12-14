import { describe, expect, it } from 'vitest';
import { closeCall, formatUsd, formatUsdShort, isRight, pickNext, playablePool, type BoxOfficeFilm } from './game';

const film = (id: string, gross: number, extra: Partial<BoxOfficeFilm> = {}): BoxOfficeFilm => ({
  id, title: id, releaseYear: 2000, worldwideGrossUsd: gross, poster: `https://upload.wikimedia.org/${id}.jpg`, wikipedia: `https://en.wikipedia.org/wiki/${id}`, sitelinks: 80, ...extra,
});

describe('box office rules', () => {
  it('judges higher and lower, and lets a tie count as right', () => {
    const a = film('a', 100_000_000);
    expect(isRight(a, film('b', 200_000_000), 'higher')).toBe(true);
    expect(isRight(a, film('b', 200_000_000), 'lower')).toBe(false);
    expect(isRight(a, film('b', 50_000_000), 'lower')).toBe(true);
    expect(isRight(a, film('b', 50_000_000), 'higher')).toBe(false);
    expect(isRight(a, film('b', 100_000_000), 'higher')).toBe(true);
    expect(isRight(a, film('b', 100_000_000), 'lower')).toBe(true);
  });

  it('never repeats a film or pairs near-equal grosses while others are left', () => {
    const pool = [film('a', 100e6), film('b', 102e6), film('c', 300e6), film('d', 900e6)];
    const seen = new Set(['a']);
    for (let i = 0; i < 50; i++) {
      const next = pickNext(pool, pool[0]!, seen, Math.random);
      expect(next.id).not.toBe('a');
      expect(closeCall(next, pool[0]!)).toBe(false);
    }
    // Pool exhausted: it still returns a film other than the one on screen.
    expect(pickNext(pool, pool[0]!, new Set(['a', 'b', 'c', 'd']), () => 0).id).not.toBe('a');
  });

  it('does not show two films with the same title side by side', () => {
    const pool = [film('q1', 100e6, { title: 'Dune' }), film('q2', 500e6, { title: 'Dune' }), film('q3', 900e6)];
    for (let i = 0; i < 30; i++) expect(pickNext(pool, pool[0]!, new Set(['q1'])).id).toBe('q3');
  });

  it('keeps only well-known films', () => {
    expect(playablePool([film('a', 100e6, { sitelinks: 20 }), film('b', 1e6), film('c', 100e6)]).map((f) => f.id)).toEqual(['c']);
  });

  it('formats dollars in both languages', () => {
    expect(formatUsd(2_847_379_794, 'en')).toBe('$2,847,379,794');
    expect(formatUsd(2_847_379_794, 'tr')).toBe('$2.847.379.794');
    expect(formatUsdShort(2_847_379_794, 'en')).toBe('$2.85 billion');
    expect(formatUsdShort(760_507_625, 'tr')).toBe('761 milyon $');
  });
});
