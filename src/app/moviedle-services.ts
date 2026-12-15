import { guessableMovies } from '../data/movies/catalog';
import { createLocalMovieRepository } from '../data/movies';
import { imdbRating, letterboxdRating, type Movie } from '../data/movies/movie';
import dailyManifest from '../games/moviedle/daily-manifest.json';
import type { DailyManifest } from '../games/moviedle/domain/daily';
import { letterboxdPageUrls, parseLetterboxdJsonLd } from './letterboxd-rating';

async function fetchImdbRating(movie: Movie): Promise<number | null> {
  const response = await fetch(`/api/omdb-rating?i=${encodeURIComponent(movie.externalIds!.imdb!)}`);
  if (!response.ok) throw new Error(`IMDb isteği başarısız: HTTP ${response.status}`);
  const data = await response.json() as { rating: number | null };
  return data.rating;
}

async function fetchLetterboxdRating(movie: Movie): Promise<{ rating: number; url: string } | null> {
  for (const url of letterboxdPageUrls(movie.title, movie.releaseYear)) {
    const pageUrl = new URL(url);
    const response = await fetch(`/api/letterboxd-proxy${pageUrl.pathname}`);
    if (!response.ok) continue;
    const rating = parseLetterboxdJsonLd(await response.text(), movie.title, movie.releaseYear);
    if (rating === null) continue;
    const persistence = await fetch('/api/letterboxd-rating', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: movie.id, rating, url }),
    });
    if (!persistence.ok) throw new Error(`Letterboxd puanı kaydedilemedi: HTTP ${persistence.status}`);
    return { rating, url };
  }
  return null;
}

async function tryRating<T>(provider: string, fetcher: () => Promise<T>): Promise<T | null> {
  try {
    return await fetcher();
  } catch (error) {
    console.warn(`${provider} puanı alınamadı:`, error);
    return null;
  }
}

async function hydrateMissingRating(movie: Movie): Promise<Movie | null> {
  const [imdbValue, letterboxdValue] = await Promise.all([
    movie.imdbRating === null && movie.externalIds?.imdb
      ? tryRating('IMDb', async () => await fetchImdbRating(movie))
      : null,
    movie.letterboxdRating === null
      ? tryRating('Letterboxd', async () => await fetchLetterboxdRating(movie))
      : null,
  ]);
  if (imdbValue === null && letterboxdValue === null) return movie;

  const retrievedAt = new Date().toISOString();
  const imdb = imdbValue === null ? movie.imdbRating : imdbRating(imdbValue);
  const letterboxd = letterboxdValue === null ? movie.letterboxdRating : letterboxdRating(letterboxdValue.rating);
  return {
    ...movie,
    imdbRating: imdb,
    letterboxdRating: letterboxd,
    ratingSources: {
      imdb: imdbValue === null
        ? movie.ratingSources?.imdb ?? null
        : {
            provider: 'IMDb',
            rating: imdbValue,
            url: 'https://www.omdbapi.com/',
            retrievedAt,
            license: 'OMDb API Terms',
          },
      letterboxd: letterboxdValue === null
        ? movie.ratingSources?.letterboxd ?? null
        : {
            provider: 'Letterboxd',
            rating: letterboxdValue.rating,
            url: letterboxdValue.url,
            retrievedAt,
            license: 'Letterboxd Terms of Use',
          },
    },
  };
}

export const movieRepository = createLocalMovieRepository(guessableMovies, hydrateMissingRating);
export const moviedleManifest: DailyManifest = dailyManifest;
