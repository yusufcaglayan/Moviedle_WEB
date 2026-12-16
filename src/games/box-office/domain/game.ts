export interface BoxOfficeFilm {
  readonly id: string;
  readonly title: string;
  readonly releaseYear: number | null;
  /** Worldwide gross in US dollars, nominal (not adjusted for inflation). */
  readonly worldwideGrossUsd: number;
  /** Where the figure was read: the Wikipedia infobox, or Wikidata when the infobox had none. */
  readonly grossSource?: string;
  readonly poster: string;
  readonly wikipedia: string;
  readonly sitelinks: number;
  /** Directors' names, from the movie catalog (printed on the card). */
  readonly directors?: readonly string[];
}

export type Guess = 'higher' | 'lower';

/** Equal grosses count as right whichever way the player guessed. */
export function isRight(known: BoxOfficeFilm, challenger: BoxOfficeFilm, guess: Guess): boolean {
  if (challenger.worldwideGrossUsd === known.worldwideGrossUsd) return true;
  return guess === 'higher' ? challenger.worldwideGrossUsd > known.worldwideGrossUsd : challenger.worldwideGrossUsd < known.worldwideGrossUsd;
}

/** Grosses closer than this (as a share of the larger one) feel like a coin toss, so they are not paired. */
export const MIN_GAP = 0.06;

export function closeCall(a: BoxOfficeFilm, b: BoxOfficeFilm): boolean {
  const high = Math.max(a.worldwideGrossUsd, b.worldwideGrossUsd);
  return (high - Math.min(a.worldwideGrossUsd, b.worldwideGrossUsd)) / high < MIN_GAP;
}

/**
 * Grosses are not adjusted for inflation, so only films released at most this many years
 * apart are paired: a 1960 ticket cost a fraction of a 2020 one.
 */
export const MAX_YEAR_GAP = 10;

export function closeInTime(a: BoxOfficeFilm, b: BoxOfficeFilm): boolean {
  return a.releaseYear !== null && b.releaseYear !== null && Math.abs(a.releaseYear - b.releaseYear) <= MAX_YEAR_GAP;
}

/**
 * The next film to compare against `against`. It is always released within MAX_YEAR_GAP
 * years of it. Within that, films not yet shown this run come first, titles are never
 * shared on screen, and near-equal grosses are avoided when anything else is left.
 */
export function pickNext(pool: readonly BoxOfficeFilm[], against: BoxOfficeFilm | null, seen: ReadonlySet<string>, random: () => number = Math.random): BoxOfficeFilm {
  if (!pool.length) throw new Error('Box office pool is empty.');
  const others = pool.filter((film) => film.id !== against?.id && film.title !== against?.title);
  const near = against ? others.filter((film) => closeInTime(film, against)) : others;
  const fresh = near.filter((film) => !seen.has(film.id));
  const fair = (films: BoxOfficeFilm[]) => against ? films.filter((film) => !closeCall(film, against)) : films;
  const from = [fair(fresh), fresh, fair(near), near, others, [...pool]].find((films) => films.length)!;
  return from[Math.floor(random() * from.length) % from.length]!;
}

/** Fewest partners (films within MAX_YEAR_GAP years) a film needs to be dealt at all. */
const MIN_PARTNERS = 12;

/**
 * Playable films: well known enough that a regular moviegoer has heard of them, with a
 * known release year and enough films from around the same years to be paired with.
 */
export function playablePool(films: readonly BoxOfficeFilm[], minimumSitelinks = 45, minimumGross = 5_000_000): BoxOfficeFilm[] {
  const known = films.filter((film) => film.sitelinks >= minimumSitelinks && film.worldwideGrossUsd >= minimumGross && film.releaseYear !== null);
  return known.filter((film) => known.filter((other) => other.id !== film.id && closeInTime(film, other)).length >= MIN_PARTNERS);
}

export function formatUsd(value: number, language: 'en' | 'tr'): string {
  return `$${new Intl.NumberFormat(language === 'tr' ? 'tr-TR' : 'en-US', { maximumFractionDigits: 0 }).format(value)}`;
}

/** Short form for small print: "$2.85 billion" / "2,85 milyar $". */
export function formatUsdShort(value: number, language: 'en' | 'tr'): string {
  const format = (n: number) => new Intl.NumberFormat(language === 'tr' ? 'tr-TR' : 'en-US', { maximumFractionDigits: n >= 100 ? 0 : n >= 10 ? 1 : 2 }).format(n);
  if (value >= 1e9) return language === 'tr' ? `${format(value / 1e9)} milyar $` : `$${format(value / 1e9)} billion`;
  return language === 'tr' ? `${format(value / 1e6)} milyon $` : `$${format(value / 1e6)} million`;
}
