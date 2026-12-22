import { describe, expect, it } from 'vitest';
import rawMovies from './catalog/movies.json';
import { dailyAnswerPool, movieCatalog } from './catalog';
import { createLocalMovieRepository } from './local-movie-repository';
import { parseMovie } from './movie';
import dailyPool from './catalog/daily-answer-pool.json';
import runtimeOverrides from './catalog/runtime-overrides.json';
import curation from '../../../scripts/data/daily-pool-curation.json';
import { isDailyAnswer } from './pools';

describe('kaynaklı yerel katalog', () => {
  it('en az 2000 benzersiz gerçek film kaydı ve doğrulanabilir revizyon bağlantısı içerir', () => {
    expect(movieCatalog.length).toBeGreaterThanOrEqual(2000);
    expect(new Set(movieCatalog.map((movie) => movie.id)).size).toBe(movieCatalog.length);
    for (const movie of rawMovies) {
      expect(movie.id).toMatch(/^Q\d+$/);
      expect(movie.title.trim()).not.toBe('');
      expect(movie.source.url).toBe(`https://www.wikidata.org/wiki/${movie.id}`);
      expect(movie.source.revision).toBeGreaterThan(0);
    }
  });

  it('keeps major popular films despite multilingual labels or incomplete comparison metadata', () => {
    for (const id of ['Q44578', 'Q24871', 'Q163872', 'Q25188', 'Q13417189']) {
      expect(movieCatalog.find((movie) => movie.id === id)?.title).toBeTruthy();
    }
    expect(dailyAnswerPool.every((movie) => !!movie.castHints?.length)).toBe(true);
    for (const movie of movieCatalog) {
      expect(movie.englishTitle).toBeTruthy();
      expect(movie.title).toBe(movie.englishTitle?.normalize('NFKC').trim());
    }
    expect(movieCatalog.find((movie) => movie.id === 'Q61448040')?.title).toBe('Parasite');
  });

  it('normalizes aliases and IDs while keeping remakes distinct', async () => {
    const repository = createLocalMovieRepository(movieCatalog);
    const example = movieCatalog.find((movie) => movie.id === 'Q1367548')!;
    expect((await repository.searchByTitle(' SEKS YALANLARI ')).map((movie) => movie.id)).toContain(example.id);
    expect(await repository.findById(' q1367548 ')).toBe(example);
    for (const key of ['imdb', 'tmdb'] as const) {
      const ids = movieCatalog.map((movie) => movie.externalIds?.[key]).filter(Boolean);
      expect(new Set(ids).size).toBe(ids.length);
    }
    const aliases = await repository.searchByTitle('sex lies and videotape');
    expect(aliases.filter((movie) => movie.id === example.id)).toHaveLength(1);
  });

  it('yalnızca kaynaklı IMDb ve Letterboxd puanlarını gerçek veri olarak sunar', () => {
    for (const movie of movieCatalog) {
      if (movie.imdbRating === null) {
        expect(movie.ratingSources?.imdb).toBeNull();
      } else {
        expect(movie.ratingSources?.imdb?.rating).toBe(movie.imdbRating);
        expect(movie.ratingSources?.imdb?.provider).toBe('IMDb');
        expect(['https://www.omdbapi.com/', 'https://datasets.imdbws.com/title.ratings.tsv.gz']).toContain(movie.ratingSources?.imdb?.url);
      }
      if (movie.letterboxdRating === null) {
        expect(movie.ratingSources?.letterboxd).toBeNull();
      } else {
        expect(movie.ratingSources?.letterboxd?.rating).toBe(movie.letterboxdRating);
        expect(movie.ratingSources?.letterboxd?.provider).toBe('Letterboxd');
        expect(movie.ratingSources?.letterboxd?.url).toMatch(/^https:\/\/letterboxd\.com\/film\//);
      }
    }
  });

  it('sağlayıcı sınırında eksik/geçersiz alanları reddeder', () => {
    const first = movieCatalog[0];
    if (!first) throw new Error('Katalog eksik');
    expect(() => parseMovie({ ...first, runtimeMinutes: -1 })).toThrow();
    expect(() => parseMovie({ ...first, genres: ['Drama', 42] })).toThrow();
    expect(() => parseMovie({ ...first, imdbRating: '8.4' })).toThrow();
    expect(() => parseMovie({ ...first, title: '' })).toThrow();
    expect(() => parseMovie({ ...first, releaseYear: NaN })).toThrow();
  });

  it('IMDb puanını ratingSources kaynağından türetir', () => {
    const sourceOnly = parseMovie({
      ...movieCatalog[0],
      imdbRating: undefined,
      ratingSources: {
        imdb: { provider: 'IMDb', rating: 8.4, url: 'https://www.omdbapi.com/', retrievedAt: '2026-12-15T00:00:00.000Z', license: 'OMDb API Terms' },
        letterboxd: null,
      },
    });
    expect(sourceOnly.imdbRating).toBe(8.4);
  });

  it('arama boşluğu ve harf büyüklüğünden bağımsız çalışır; bulunamayan ID null verir', async () => {
    const repository = createLocalMovieRepository(movieCatalog);
    const results = await repository.searchByTitle('  PULP FICTION  ');
    expect(results.map((movie) => movie.id)).toContain('Q104123');
    await expect(repository.searchByTitle('')).resolves.toEqual([]);
    await expect(repository.findById('not-real')).resolves.toBeNull();
  });

  it('keeps the full guess catalog while the daily pool holds about 500 recognisable films', () => {
    expect(movieCatalog).toHaveLength(3151);
    expect(dailyAnswerPool.length).toBeGreaterThanOrEqual(480);
    expect(dailyAnswerPool.length).toBeLessThanOrEqual(520);
    expect(dailyAnswerPool.every((movie) => isDailyAnswer(movie))).toBe(true);
    expect(dailyPool.films.map((film) => film.id).sort()).toEqual(dailyAnswerPool.map((movie) => movie.id).sort());
    for (const id of Object.keys(curation.include)) expect(dailyAnswerPool.some((movie) => movie.id === id)).toBe(true);
    for (const id of Object.keys(curation.exclude)) {
      expect(dailyAnswerPool.some((movie) => movie.id === id)).toBe(false);
      expect(movieCatalog.some((movie) => movie.id === id)).toBe(true);
    }
  });

  it('fills conflicting runtimes from the sourced override list without replacing Wikidata values', () => {
    const raw = new Map(rawMovies.map((movie) => [movie.id, movie]));
    for (const [id, minutes] of Object.entries(runtimeOverrides.runtimeMinutes)) {
      expect(raw.get(id)?.runtimeMinutes).toBeNull();
      expect(movieCatalog.find((movie) => movie.id === id)?.runtimeMinutes).toBe(minutes);
    }
    expect(movieCatalog.find((movie) => movie.id === 'Q127367')?.runtimeMinutes).toBe(178);
    expect(movieCatalog.find((movie) => movie.id === 'Q134773')?.runtimeMinutes).toBe(142);
  });
});
