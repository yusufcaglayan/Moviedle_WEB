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
 * The next film to compare against `against`. Films already shown this run are not
 * repeated (until the pool runs dry), titles are never shared on screen, and near-equal
 * grosses are avoided when anything else is left.
 */
export function pickNext(pool: readonly BoxOfficeFilm[], against: BoxOfficeFilm | null, seen: ReadonlySet<string>, random: () => number = Math.random): BoxOfficeFilm {
  if (!pool.length) throw new Error('Box office pool is empty.');
  const fresh = pool.filter((film) => !seen.has(film.id) && film.id !== against?.id && film.title !== against?.title);
  const candidates = fresh.length ? fresh : pool.filter((film) => film.id !== against?.id);
  const fair = against ? candidates.filter((film) => !closeCall(film, against)) : candidates;
  const from = fair.length ? fair : candidates.length ? candidates : pool;
  return from[Math.floor(random() * from.length) % from.length]!;
}

/** Playable films: well known enough that a regular moviegoer has heard of them. */
export function playablePool(films: readonly BoxOfficeFilm[], minimumSitelinks = 45, minimumGross = 5_000_000): BoxOfficeFilm[] {
  return films.filter((film) => film.sitelinks >= minimumSitelinks && film.worldwideGrossUsd >= minimumGross);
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
