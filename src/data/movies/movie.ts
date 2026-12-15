export type ImdbRating = number & { readonly __scale: 'IMDb/10' };
export type LetterboxdRating = number & { readonly __scale: 'Letterboxd/5' };

function rating(value: number, maximum: number): number {
  if (!Number.isFinite(value) || value < 0 || value > maximum) {
    throw new RangeError(`Puan 0–${maximum} aralığında olmalı.`);
  }
  return value;
}

export const imdbRating = (value: number): ImdbRating => rating(value, 10) as ImdbRating;
export const letterboxdRating = (value: number): LetterboxdRating => rating(value, 5) as LetterboxdRating;

export interface RatingSource {
  readonly provider: 'IMDb' | 'Letterboxd';
  readonly rating: number;
  readonly url: string;
  readonly retrievedAt: string;
  readonly license: string;
}

export interface Movie {
  readonly id: string;
  readonly title: string;
  readonly originalTitle?: string | null;
  readonly englishTitle?: string | null;
  /** Small sourced cast subset for the first hint, not a complete credits list. */
  readonly castHints?: readonly string[] | null;
  readonly releaseYear: number | null;
  readonly imdbRating: ImdbRating | null;
  readonly letterboxdRating: LetterboxdRating | null;
  readonly runtimeMinutes: number | null;
  readonly runtimeVariants?: readonly number[];
  readonly genres: readonly string[] | null;
  readonly directors: readonly string[] | null;
  readonly productionCountries: readonly string[] | null;
  /** Wikidata P364, regional varieties folded (American English → English). */
  readonly originalLanguages?: readonly string[] | null;
  readonly productionStudios: readonly string[] | null;
  readonly aliases?: readonly string[];
  readonly externalIds?: { readonly imdb: string | null; readonly tmdb: string | null };
  readonly popularity?: { readonly wikimediaSitelinks: number };
  readonly ratingSources?: { readonly imdb: RatingSource | null; readonly letterboxd: RatingSource | null };
}

/** JSON / gelecekteki sağlayıcı sınırında çalışma zamanı doğrulaması. */
export function parseMovie(input: unknown): Movie {
  if (!input || typeof input !== 'object') throw new Error('Geçersiz film kaydı.');
  const value = input as Record<string, unknown>;
  for (const key of ['id', 'title']) {
    if (typeof value[key] !== 'string' || !value[key].trim()) throw new Error(`Geçersiz ${key}.`);
  }
  for (const key of ['releaseYear', 'runtimeMinutes']) {
    if (value[key] !== null && (typeof value[key] !== 'number' || !Number.isInteger(value[key]) || value[key] <= 0)) {
      throw new Error(`Geçersiz ${key}.`);
    }
  }
  for (const key of ['genres', 'directors', 'productionCountries', 'productionStudios']) {
    if (value[key] !== null && (!Array.isArray(value[key]) || !value[key].every((item: unknown) => typeof item === 'string' && item.trim()))) {
      throw new Error(`Geçersiz ${key}.`);
    }
  }
  if (value.originalLanguages !== undefined && value.originalLanguages !== null && (!Array.isArray(value.originalLanguages) || !value.originalLanguages.every((item: unknown) => typeof item === 'string' && item.trim()))) throw new Error('Invalid original languages.');
  if (value.imdbRating !== undefined && value.imdbRating !== null && typeof value.imdbRating !== 'number') throw new Error('Geçersiz IMDb puanı.');
  if (value.letterboxdRating !== undefined && value.letterboxdRating !== null && typeof value.letterboxdRating !== 'number') throw new Error('Geçersiz Letterboxd puanı.');
  if (value.aliases !== undefined && (!Array.isArray(value.aliases) || !value.aliases.every((item) => typeof item === 'string' && item.trim()))) throw new Error('Invalid aliases.');
  if (value.originalTitle !== undefined && value.originalTitle !== null && (typeof value.originalTitle !== 'string' || !value.originalTitle.trim())) throw new Error('Invalid original title.');
  if (value.englishTitle !== undefined && value.englishTitle !== null && (typeof value.englishTitle !== 'string' || !value.englishTitle.trim())) throw new Error('Invalid English title.');
  if (value.castHints !== undefined && value.castHints !== null && (!Array.isArray(value.castHints) || !value.castHints.every((item) => typeof item === 'string' && item.trim()))) throw new Error('Invalid cast hint.');
  if (value.runtimeVariants !== undefined && (!Array.isArray(value.runtimeVariants) || !value.runtimeVariants.every((item) => typeof item === 'number' && Number.isInteger(item) && item > 0))) throw new Error('Invalid runtime variants.');
  if (value.externalIds !== undefined) {
    const ids = value.externalIds as Record<string, unknown>;
    if (!ids || (ids.imdb !== null && (typeof ids.imdb !== 'string' || !/^tt\d+$/.test(ids.imdb))) || (ids.tmdb !== null && (typeof ids.tmdb !== 'string' || !/^\d+$/.test(ids.tmdb)))) throw new Error('Invalid external IDs.');
  }
  if (value.popularity !== undefined) {
    const popularity = value.popularity as Record<string, unknown>;
    if (!popularity || typeof popularity.wikimediaSitelinks !== 'number' || !Number.isInteger(popularity.wikimediaSitelinks) || popularity.wikimediaSitelinks < 0) throw new Error('Invalid popularity.');
  }
  if (value.ratingSources !== undefined) {
    const sources = value.ratingSources as Record<string, unknown>;
    if (!sources) throw new Error('Invalid rating sources.');
    for (const [key, provider] of [['imdb', 'IMDb'], ['letterboxd', 'Letterboxd']]) {
      const source = sources[key!] as Record<string, unknown> | null;
      if (source !== null && (!source || source.provider !== provider || typeof source.rating !== 'number' || source.rating < 0 || source.rating > (key === 'imdb' ? 10 : 5) || typeof source.url !== 'string' || !source.url.startsWith('https://') || typeof source.retrievedAt !== 'string' || !Number.isFinite(Date.parse(source.retrievedAt)) || typeof source.license !== 'string' || !source.license.trim())) throw new Error('Invalid rating provenance.');
    }
  }
  const ratingSources = value.ratingSources as { imdb: RatingSource | null; letterboxd: RatingSource | null } | undefined;
  return {
    id: (value.id as string).trim().replace(/^q(?=\d+$)/, 'Q'),
    title: ((value.englishTitle ?? value.title) as string).normalize('NFKC').trim(),
    ...(value.originalTitle === undefined ? {} : { originalTitle: value.originalTitle as string | null }),
    ...(value.englishTitle === undefined ? {} : { englishTitle: value.englishTitle as string | null }),
    ...(value.castHints === undefined ? {} : { castHints: value.castHints as readonly string[] | null }),
    releaseYear: value.releaseYear as number | null,
    runtimeMinutes: value.runtimeMinutes as number | null,
    ...(value.runtimeVariants === undefined ? {} : { runtimeVariants: value.runtimeVariants as readonly number[] }),
    imdbRating: ratingSources?.imdb ? imdbRating(ratingSources.imdb.rating) : value.imdbRating == null ? null : imdbRating(value.imdbRating as number),
    letterboxdRating: ratingSources?.letterboxd ? letterboxdRating(ratingSources.letterboxd.rating) : value.letterboxdRating == null ? null : letterboxdRating(value.letterboxdRating as number),
    genres: value.genres as readonly string[] | null,
    directors: value.directors as readonly string[] | null,
    productionCountries: value.productionCountries as readonly string[] | null,
    productionStudios: value.productionStudios as readonly string[] | null,
    ...(value.originalLanguages === undefined ? {} : { originalLanguages: value.originalLanguages as readonly string[] | null }),
    aliases: [...new Set([...(value.aliases ?? []) as string[], value.title as string, ...(typeof value.originalTitle === 'string' ? [value.originalTitle] : [])].map((name) => name.normalize('NFKC').trim()))],
    ...(value.externalIds === undefined ? {} : { externalIds: value.externalIds as NonNullable<Movie['externalIds']> }),
    ...(value.popularity === undefined ? {} : { popularity: value.popularity as NonNullable<Movie['popularity']> }),
    ...(value.ratingSources === undefined ? {} : { ratingSources: value.ratingSources as NonNullable<Movie['ratingSources']> }),
  };
}
