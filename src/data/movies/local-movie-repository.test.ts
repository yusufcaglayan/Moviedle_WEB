import { describe, expect, it } from 'vitest';
import { createLocalMovieRepository } from './local-movie-repository';
import { parseMovie } from './movie';
import { syntheticMovie } from '../../games/moviedle/test-fixtures';
import { imdbRating, letterboxdRating } from './movie';

describe('popular-first search', () => {
  it('ranks popularity before synthetic test ratings and uses rating only to break a popularity tie', async () => {
    const movies = [
      { ...syntheticMovie, id: 'low-pop', title: 'TEST FILM A', popularity: { wikimediaSitelinks: 10 }, imdbRating: 9.9 },
      { ...syntheticMovie, id: 'popular', title: 'TEST FILM B', popularity: { wikimediaSitelinks: 100 }, imdbRating: 5 },
      { ...syntheticMovie, id: 'popular-high-score', title: 'TEST FILM C', popularity: { wikimediaSitelinks: 100 }, imdbRating: 8 },
    ].map(parseMovie);
    expect((await createLocalMovieRepository(movies).searchByTitle('TEST FILM')).map((movie) => movie.id)).toEqual(['popular-high-score', 'popular', 'low-pop']);
  });
  it('displays the English title and keeps native and localized names searchable', async () => {
    const movie = parseMovie({ ...syntheticMovie, title: 'TEST ONLY: Yerel ad', originalTitle: 'TEST ONLY: Özgün ad', englishTitle: 'TEST ONLY: English title', aliases: ['TEST ONLY: Yerel ad'] });
    expect(movie.title).toBe('TEST ONLY: English title');
    expect((await createLocalMovieRepository([movie]).searchByTitle('yerel ad'))[0]?.id).toBe(movie.id);
    expect((await createLocalMovieRepository([movie]).searchByTitle('ozgun ad'))[0]?.id).toBe(movie.id);
  });
  it('does not hydrate during search and hydrates once when a film is selected', async () => {
    const movie = parseMovie({ ...syntheticMovie, id: 'Q100', title: 'Rating hydration', imdbRating: null, externalIds: { imdb: 'tt1234567', tmdb: null } });
    let hydrationCalls = 0;
    const repository = createLocalMovieRepository([movie], async (candidate) => {
      hydrationCalls += 1;
      return {
        ...candidate,
        imdbRating: imdbRating(8.4),
        ratingSources: {
          imdb: { provider: 'IMDb', rating: 8.4, url: 'https://www.omdbapi.com/', retrievedAt: '2026-12-15T00:00:00.000Z', license: 'OMDb API Terms' },
          letterboxd: null,
        },
      };
    });

    const result = await repository.searchByTitle('Rating hydration');
    expect(result[0]?.imdbRating).toBeNull();
    expect(hydrationCalls).toBe(0);
    expect((await repository.findById('Q100'))?.imdbRating).toBe(8.4);
    expect(hydrationCalls).toBe(1);
    expect((await repository.findById('Q100'))?.ratingSources?.imdb?.rating).toBe(8.4);
    expect(hydrationCalls).toBe(1);
  });
  it('does not hydrate a film whose IMDb rating is already available', async () => {
    const movie = parseMovie({ ...syntheticMovie, id: 'Q101', title: 'Already rated', imdbRating: 8.4, externalIds: { imdb: 'tt7654321', tmdb: null } });
    let hydrationCalls = 0;
    const repository = createLocalMovieRepository([movie], async (candidate) => {
      hydrationCalls += 1;
      return candidate;
    });

    expect((await repository.findById('Q101'))?.imdbRating).toBe(8.4);
    expect(hydrationCalls).toBe(0);
  });
  it('hydrates a missing Letterboxd rating even when IMDb is already available', async () => {
    const movie = parseMovie({
      ...syntheticMovie,
      id: 'Q102',
      title: 'Letterboxd hydration',
      imdbRating: 8.4,
      letterboxdRating: null,
      externalIds: { imdb: 'tt7654321', tmdb: null },
    });
    let hydrationCalls = 0;
    const repository = createLocalMovieRepository([movie], async (candidate) => {
      hydrationCalls += 1;
      return {
        ...candidate,
        letterboxdRating: letterboxdRating(4.2),
        ratingSources: {
          imdb: candidate.ratingSources?.imdb ?? null,
          letterboxd: {
            provider: 'Letterboxd',
            rating: 4.2,
            url: 'https://letterboxd.com/film/letterboxd-hydration/',
            retrievedAt: '2026-12-15T00:00:00.000Z',
            license: 'Letterboxd Terms of Use',
          },
        },
      };
    });

    expect((await repository.findById('Q102'))?.letterboxdRating).toBe(4.2);
    expect(hydrationCalls).toBe(1);
  });
});
