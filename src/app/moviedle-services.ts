import { guessableMovies } from '../data/movies/catalog';
import { createLocalMovieRepository } from '../data/movies';
import { imdbRating, type Movie } from '../data/movies/movie';
import dailyManifest from '../games/moviedle/daily-manifest.json';
import type { DailyManifest } from '../games/moviedle/domain/daily';

async function hydrateMissingRating(movie: Movie): Promise<Movie | null> {
  try {
    const response = await fetch(`/api/omdb-rating?i=${encodeURIComponent(movie.externalIds!.imdb!)}`);
    if (!response.ok) return null;
    const data = await response.json() as { rating: number | null };
    if (data.rating === null) return null;
    const rating = imdbRating(data.rating);
    return {
      ...movie,
      imdbRating: rating,
      ratingSources: {
        ...movie.ratingSources,
        letterboxd: movie.ratingSources?.letterboxd ?? null,
        imdb: {
          provider: 'IMDb',
          rating,
          url: 'https://www.omdbapi.com/',
          retrievedAt: new Date().toISOString(),
          license: 'OMDb API Terms',
        },
      },
    };
  } catch {
    return null;
  }
}

export const movieRepository = createLocalMovieRepository(guessableMovies, hydrateMissingRating);
export const moviedleManifest: DailyManifest = dailyManifest;
