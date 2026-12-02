import { describe, expect, it } from 'vitest';
import { createTmdbAdapter } from './tmdb.mjs';

describe('TMDB import adapter (explicit synthetic responses, no network)', () => {
  it('requires an import-time secret and rejects unsafe identifiers', async () => {
    await expect(createTmdbAdapter({ token: '' }).findById('1')).rejects.toThrow('TMDB_READ_ACCESS_TOKEN');
    await expect(createTmdbAdapter({ token: 'TEST_ONLY' }).findById('../1')).rejects.toThrow('Invalid TMDB');
  });
  it('preserves multi-value metadata and never repurposes the TMDB rating', async () => {
    const calls = [];
    const adapter = createTmdbAdapter({ token: 'TEST_ONLY', fetcher: async (url, options) => {
      calls.push({ url, options });
      return new Response(JSON.stringify({ id: 1, title: 'SYNTHETIC TEST', original_title: 'EXAMPLE', release_date: '2000-01-01', runtime: 120, vote_average: 9.8, genres: [{ name: 'Drama' }], credits: { crew: [{ job: 'Director', name: 'Director A' }, { job: 'Director', name: 'Director B' }] }, production_countries: [{ name: 'Country A' }, { name: 'Country B' }], production_companies: [{ name: 'Studio A' }, { name: 'Studio B' }] }));
    } });
    const movie = await adapter.findById('1');
    expect(movie.directors).toHaveLength(2);
    expect(movie.productionCountries).toHaveLength(2);
    expect(movie.productionStudios).toHaveLength(2);
    expect(movie.imdbRating).toBeNull();
    expect(movie.letterboxdRating).toBeNull();
    expect(calls[0].options.headers.Authorization).toBe('Bearer TEST_ONLY');
    expect(calls[0].url).not.toContain('TEST_ONLY');
  });
  it('respects Retry-After without live calls', async () => {
    const delays = [];
    let calls = 0;
    const adapter = createTmdbAdapter({ token: 'TEST_ONLY', pause: async (ms) => { delays.push(ms); }, fetcher: async () => ++calls === 1 ? new Response('', { status: 429, headers: { 'Retry-After': '2' } }) : new Response(JSON.stringify({ id: 2, title: 'SYNTHETIC TEST' })) });
    expect((await adapter.findById(2)).runtimeMinutes).toBeNull();
    expect(delays).toContain(2000);
    expect(calls).toBe(2);
  });
});
