import type { Movie } from '../../../data/movies';

/**
 * Grid categories are built from catalog fields that are complete for (nearly)
 * every film, plus the sourced IMDb rating category. Ratings and studios are
 * otherwise omitted because they are empty or inconsistent for too many films.
 */
export type CategoryKind = 'decade' | 'genre' | 'director' | 'actor' | 'language' | 'runtime' | 'title' | 'rating';

export interface Category {
  readonly id: string;
  readonly kind: CategoryKind;
  readonly label: { readonly en: string; readonly tr: string };
  readonly matches: (movie: Movie) => boolean;
}

const words = (movie: Movie) => (movie.englishTitle ?? movie.title).normalize('NFKC').split(/[\s:–—-]+/u).filter((word) => /[\p{L}\p{N}]/u.test(word));
const hasGenre = (movie: Movie, test: (genre: string) => boolean) => (movie.genres ?? []).some((genre) => test(genre.toLowerCase()));

/** Wikidata genres are fine-grained, so each grid genre groups the related tags. */
const GENRES: readonly { id: string; en: string; tr: string; test: (genre: string) => boolean }[] = [
  { id: 'horror', en: 'Horror', tr: 'Korku', test: (g) => g.includes('horror') || ['slasher film', 'zombie film', 'vampire film', 'monster film', 'ghost film'].includes(g) },
  { id: 'scifi', en: 'Science fiction', tr: 'Bilimkurgu', test: (g) => g.includes('science fiction') || ['space opera', 'dystopian film', 'post-apocalyptic film', 'cyberpunk film'].includes(g) },
  { id: 'comedy', en: 'Comedy', tr: 'Komedi', test: (g) => g.includes('comedy') },
  { id: 'crime', en: 'Crime', tr: 'Suç', test: (g) => g.includes('crime') || ['gangster film', 'heist film', 'neo-noir', 'film noir'].includes(g) },
  { id: 'war', en: 'War', tr: 'Savaş', test: (g) => ['war film', 'anti-war film', 'war drama'].includes(g) },
  { id: 'romance', en: 'Romance', tr: 'Romantik', test: (g) => g === 'romance film' || g.includes('romantic') },
  { id: 'fantasy', en: 'Fantasy', tr: 'Fantastik', test: (g) => g.includes('fantasy') || g === 'sword and sorcery film' },
  { id: 'thriller', en: 'Thriller', tr: 'Gerilim', test: (g) => g.includes('thriller') || g === 'suspense film' },
  { id: 'action', en: 'Action', tr: 'Aksiyon', test: (g) => g.includes('action') },
  { id: 'adventure', en: 'Adventure', tr: 'Macera', test: (g) => g.includes('adventure') },
  { id: 'western', en: 'Western', tr: 'Western', test: (g) => g.includes('western') },
  { id: 'musical', en: 'Musical', tr: 'Müzikal', test: (g) => g === 'musical film' },
  { id: 'superhero', en: 'Superhero', tr: 'Süper kahraman', test: (g) => g === 'superhero film' },
  { id: 'biopic', en: 'Biographical', tr: 'Biyografi', test: (g) => g === 'biographical film' },
  { id: 'spy', en: 'Spy', tr: 'Casus', test: (g) => g === 'spy film' },
];

const DECADES: readonly { id: string; en: string; tr: string; from: number; to: number }[] = [
  { id: 'pre1980', en: 'Released before 1980', tr: '1980 öncesi', from: 0, to: 1979 },
  { id: '1980s', en: 'Released in the 1980s', tr: '1980’ler', from: 1980, to: 1989 },
  { id: '1990s', en: 'Released in the 1990s', tr: '1990’lar', from: 1990, to: 1999 },
  { id: '2000s', en: 'Released in the 2000s', tr: '2000’ler', from: 2000, to: 2009 },
  { id: '2010s', en: 'Released in the 2010s', tr: '2010’lar', from: 2010, to: 2019 },
  { id: '2020s', en: 'Released in 2020 or later', tr: '2020 ve sonrası', from: 2020, to: 9999 },
];

/** Only countries an ordinary moviegoer can place a film in without looking it up. */
/**
 * Spoken language, not production country: "French production" took in Dunkirk
 * and Love Actually through a co-producer, which no viewer could know. A film
 * counts when the language is its main one (listed first on Wikidata) and it is
 * not an English-language film, so a few lines of French don't make Dunkirk French.
 */
const LANGUAGES: readonly { name: string; en: string; tr: string }[] = [
  { name: 'French', en: 'French', tr: 'Fransızca' },
  { name: 'Italian', en: 'Italian', tr: 'İtalyanca' },
  { name: 'Spanish', en: 'Spanish', tr: 'İspanyolca' },
  { name: 'German', en: 'German', tr: 'Almanca' },
  { name: 'Japanese', en: 'Japanese', tr: 'Japonca' },
];
export const spokenIn = (movie: Movie, language: string) => {
  const languages = movie.originalLanguages ?? [];
  return languages[0] === language && !languages.includes('English');
};

/** People with enough catalog films to make solvable cells. */
const MIN_PERSON_FILMS = 8;

export function buildCategories(movies: readonly Movie[]): Category[] {
  const categories: Category[] = [
    ...DECADES.map(({ id, en, tr, from, to }): Category => ({ id: `decade:${id}`, kind: 'decade', label: { en, tr }, matches: (movie) => movie.releaseYear !== null && movie.releaseYear >= from && movie.releaseYear <= to })),
    ...GENRES.map(({ id, en, tr, test }): Category => ({ id: `genre:${id}`, kind: 'genre', label: { en, tr }, matches: (movie) => hasGenre(movie, test) })),
    ...LANGUAGES.map(({ name, en, tr }): Category => ({ id: `language:${name}`, kind: 'language', label: { en: `${en}-language film`, tr: `${tr} film` }, matches: (movie) => spokenIn(movie, name) })),
    // The single languages are rare in a mostly-English catalog; this one fits many more boards.
    { id: 'language:not-english', kind: 'language', label: { en: 'Not English', tr: 'İngilizce dışı' }, matches: (movie) => !!movie.originalLanguages?.length && !movie.originalLanguages.includes('English') },
    // Runtime is left out on purpose: few players know a film's length in minutes.
    { id: 'title:one-word', kind: 'title', label: { en: 'One-word title', tr: 'Tek kelimelik ad' }, matches: (movie) => words(movie).length === 1 },
    { id: 'title:number', kind: 'title', label: { en: 'Title contains a digit', tr: 'Adında rakam var' }, matches: (movie) => /\d/.test(movie.englishTitle ?? movie.title) },
    { id: 'title:the', kind: 'title', label: { en: 'Title starts with ‘The’', tr: 'Adı ‘The’ ile başlar' }, matches: (movie) => /^the\s/i.test(movie.englishTitle ?? movie.title) },
    { id: 'rating:imdb-7.5', kind: 'rating', label: { en: 'IMDb rating 7.5 or higher', tr: 'IMDb puanı 7.5 veya üzeri' }, matches: (movie) => movie.imdbRating !== null && movie.imdbRating >= 7.5 },
  ];
  const count = (values: readonly string[]) => values.reduce((map, value) => map.set(value, (map.get(value) ?? 0) + 1), new Map<string, number>());
  const directors = count(movies.flatMap((movie) => movie.directors ?? []));
  const actors = count(movies.flatMap((movie) => movie.castHints?.slice(0, 1) ?? []));
  for (const [name, films] of [...directors].sort(([a], [b]) => a.localeCompare(b))) {
    if (films >= MIN_PERSON_FILMS) categories.push({ id: `director:${name}`, kind: 'director', label: { en: `Directed by ${name}`, tr: `Yönetmen: ${name}` }, matches: (movie) => (movie.directors ?? []).includes(name) });
  }
  for (const [name, films] of [...actors].sort(([a], [b]) => a.localeCompare(b))) {
    if (films >= MIN_PERSON_FILMS) categories.push({ id: `actor:${name}`, kind: 'actor', label: { en: `${name} in the lead`, tr: `Başrolde ${name}` }, matches: (movie) => movie.castHints?.[0] === name });
  }
  return categories;
}
