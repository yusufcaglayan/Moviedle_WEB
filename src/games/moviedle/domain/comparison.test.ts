import { describe, expect, it } from 'vitest';
import { imdbRating, letterboxdRating, parseMovie } from '../../../data/movies/movie';
import { syntheticMovie } from '../test-fixtures';
import { compareMovies, compareNumber, compareSet, formatNumber } from './comparison';

describe('sayısal karşılaştırma', () => {
  it.each([
    [2000, 2000, { status: 'correct' }],
    [2000, 2001, { status: 'incorrect', direction: 'up' }],
    [2001, 2000, { status: 'incorrect', direction: 'down' }],
    [null, 2000, { status: 'unknown' }],
    [2000, null, { status: 'unknown' }],
    [null, null, { status: 'unknown' }],
    [0, 0, { status: 'correct' }],
  ] as const)('%s → %s', (guess, target, expected) => {
    expect(compareNumber(guess, target)).toEqual(expected);
  });

  it('IMDb/Letterboxd ölçeklerini ayrı doğrular ve dönüştürmez (sentetik puanlar)', () => {
    expect(formatNumber('imdbRating', syntheticMovie.imdbRating)).toBe('8.2/10');
    expect(formatNumber('letterboxdRating', syntheticMovie.letterboxdRating)).toBe('4.1/5');
    expect(formatNumber('runtimeMinutes', syntheticMovie.runtimeMinutes)).toBe('148 dk');
    expect(() => imdbRating(10.1)).toThrow(RangeError);
    expect(() => letterboxdRating(5.1)).toThrow(RangeError);
    expect(() => imdbRating(-1)).toThrow(RangeError);
    expect(() => letterboxdRating(NaN)).toThrow(RangeError);
    expect(imdbRating(10)).toBe(10);
    expect(letterboxdRating(5)).toBe(5);
    expect(() => parseMovie({ ...syntheticMovie, letterboxdRating: 8.2 })).toThrow();
  });

  it('her sayısal alanın yönünü bağımsız hesaplar', () => {
    const guess = { ...syntheticMovie, releaseYear: 1990, imdbRating: imdbRating(9), letterboxdRating: letterboxdRating(3), runtimeMinutes: 150 };
    const result = compareMovies(guess, syntheticMovie);
    expect(result.releaseYear.direction).toBe('up');
    expect(result.imdbRating.direction).toBe('down');
    expect(result.letterboxdRating.direction).toBe('up');
    expect(result.runtimeMinutes.direction).toBe('down');
  });

  it('eksik iki puanı eşleşme veya gerçek uyuşmazlık saymaz', () => {
    const unknown = { ...syntheticMovie, imdbRating: null, letterboxdRating: null };
    expect(compareMovies(unknown, unknown).imdbRating).toEqual({ status: 'unknown' });
    expect(compareMovies(syntheticMovie, unknown).letterboxdRating).toEqual({ status: 'unknown' });
    expect(formatNumber('imdbRating', null)).toBe('Veri yok');
  });
});

describe('küme karşılaştırması', () => {
  it('türlerde sıra ve tekrarları yok sayarak tam/kısmi/yok eşleşmesi verir', () => {
    expect(compareSet(['Drama', 'Mystery', 'Drama'], ['Mystery', 'Drama'], true).status).toBe('correct');
    expect(compareSet(['Drama', 'Comedy'], ['Drama', 'Mystery'], true).status).toBe('partial');
    expect(compareSet(['Comedy'], ['Drama'], true).status).toBe('incorrect');
  });

  it.each(['directors', 'productionCountries', 'productionStudios'] as const)('%s: ikinci elemanda ortak değer yeterlidir', (field) => {
    const target = syntheticMovie[field];
    const common = target?.[1];
    if (!common) throw new Error('Sentetik test fixture eksik');
    expect(compareMovies({ ...syntheticMovie, [field]: ['Other', common] }, syntheticMovie)[field].status).toBe('correct');
    expect(compareMovies({ ...syntheticMovie, [field]: ['Other'] }, syntheticMovie)[field].status).toBe('incorrect');
    expect(compareMovies({ ...syntheticMovie, [field]: null }, syntheticMovie)[field].status).toBe('unknown');
  });

  it('null ve boş dizileri eksik veri sayar', () => {
    expect(compareSet(null, ['Drama'], true).status).toBe('unknown');
    expect(compareSet(['Drama'], [], true).status).toBe('unknown');
    expect(compareSet([], []).status).toBe('unknown');
  });
});
