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

  it('only pairs films released at most 10 years apart', () => {
    const pool = [film('old', 50e6, { releaseYear: 1960 }), film('mid', 90e6, { releaseYear: 1975 }), film('new', 400e6, { releaseYear: 2010 }), film('near', 800e6, { releaseYear: 2001 }), film('edge', 300e6, { releaseYear: 2020 })];
    const against = pool[2]!;
    for (let i = 0; i < 50; i++) expect(['near', 'edge']).toContain(pickNext(pool, against, new Set([against.id])).id);
    // Even once every partner was shown, it repeats one rather than break the rule.
    expect(['near', 'edge']).toContain(pickNext(pool, against, new Set(pool.map((f) => f.id)), () => 0.99).id);
  });

  it('keeps only well-known films that have enough partners from around the same years', () => {
    const many = Array.from({ length: 13 }, (_, i) => film(`f${i}`, 100e6 + i * 1e7, { releaseYear: 2000 + (i % 5) }));
    const ids = playablePool([...many, film('famous-but-unknown', 100e6, { sitelinks: 20 }), film('small', 1e6), film('lonely', 100e6, { releaseYear: 1925 }), film('undated', 100e6, { releaseYear: null })]).map((f) => f.id);
    expect(ids).toEqual(many.map((f) => f.id));
  });

  it('formats dollars in both languages', () => {
    expect(formatUsd(2_847_379_794, 'en')).toBe('$2,847,379,794');
    expect(formatUsd(2_847_379_794, 'tr')).toBe('$2.847.379.794');
    expect(formatUsdShort(2_847_379_794, 'en')).toBe('$2.85 billion');
    expect(formatUsdShort(760_507_625, 'tr')).toBe('761 milyon $');
  });
});
