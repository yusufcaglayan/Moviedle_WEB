import { imdbRating, type Movie } from '../data/movies/movie';

export async function fetchImdbRating(movie: Movie): Promise<number | null> {
  const imdbId = movie.externalIds?.imdb;
  if (!imdbId) return null;
  const response = await fetch(`/api/omdb-rating?i=${encodeURIComponent(imdbId)}`);
  if (!response.ok) throw new Error(`IMDb isteği başarısız: HTTP ${response.status}`);
  const data = await response.json() as { rating: number | null };
  return data.rating;
}

export async function hydrateMissingImdbRating(movie: Movie): Promise<Movie> {
  if (movie.imdbRating !== null || !movie.externalIds?.imdb) return movie;
  try {
    const rating = await fetchImdbRating(movie);
    if (rating === null) return movie;
    return {
      ...movie,
      imdbRating: imdbRating(rating),
      ratingSources: {
        imdb: {
          provider: 'IMDb',
          rating,
          url: 'https://www.omdbapi.com/',
          retrievedAt: new Date().toISOString(),
          license: 'OMDb API Terms',
        },
        letterboxd: movie.ratingSources?.letterboxd ?? null,
      },
    };
  } catch (error) {
    console.warn('IMDb puanı alınamadı:', error);
    return movie;
  }
}
