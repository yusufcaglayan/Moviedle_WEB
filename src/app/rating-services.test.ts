import { afterEach, describe, expect, it, vi } from 'vitest';
import { syntheticMovie } from '../games/moviedle/test-fixtures';
import { hydrateMissingImdbRating } from './rating-services';

describe('IMDb rating hydration', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('hydrates a missing IMDb rating from the OMDb endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ rating: 7.5 }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const movie = {
      ...syntheticMovie,
      imdbRating: null,
      externalIds: { imdb: 'tt1234567', tmdb: null },
    };

    const hydrated = await hydrateMissingImdbRating(movie);

    expect(fetchMock).toHaveBeenCalledWith('/api/omdb-rating?i=tt1234567');
    expect(hydrated.imdbRating).toBe(7.5);
    expect(hydrated.ratingSources?.imdb).toMatchObject({
      provider: 'IMDb',
      rating: 7.5,
      url: 'https://www.omdbapi.com/',
      license: 'OMDb API Terms',
    });
  });
});
