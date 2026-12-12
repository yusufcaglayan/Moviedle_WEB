/**
 * Deck ("shuffle") scheduling for daily answers.
 *
 * - Every film in the pool is dealt once per cycle; no film repeats until the whole pool
 *   has been dealt.
 * - Each cycle is shuffled with a fixed seed, so the same input always gives the same days.
 * - A film is not dealt again within `minGapDays` of its last day (this only matters at
 *   the start of a new cycle).
 * - New films that have never been an answer ("fresh") get a slot every
 *   `freshEveryDays` days, most popular first, so they do not wait for a random place.
 *
 * Published days are passed in as `history` and are never changed; the state of the
 * current cycle is rebuilt by replaying them.
 */
export interface DeckFilm {
  readonly id: string;
  /** Released recently; dealt early the first time it enters the schedule. */
  readonly fresh: boolean;
}

export interface DeckOptions {
  readonly minGapDays: number;
  readonly freshEveryDays: number;
  readonly seed: string;
}

/** FNV-1a 32-bit. Stable across Node and browsers; only used for ordering. */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 0x01000193) >>> 0;
  }
  return value;
}

/** Popularity order of the pool decides which fresh film goes first. */
export function extendSchedule(history: readonly string[], pool: readonly DeckFilm[], days: number, options: DeckOptions): string[] {
  if (pool.length === 0) throw new Error('Empty answer pool.');
  if (new Set(pool.map((film) => film.id)).size !== pool.length) throw new Error('Duplicate film in answer pool.');
  const poolIds = new Set(pool.map((film) => film.id));
  const fresh = new Set(pool.filter((film) => film.fresh).map((film) => film.id));
  const lastSeen = new Map<string, number>();
  const dealt = new Set<string>();
  let cycle = 0;
  let lastFreshDay = -Infinity;

  const record = (id: string, day: number) => {
    if (fresh.has(id) && !lastSeen.has(id)) lastFreshDay = day;
    lastSeen.set(id, day);
    if (!poolIds.has(id)) return;
    dealt.add(id);
    if (dealt.size === poolIds.size) { cycle += 1; dealt.clear(); }
  };
  history.forEach(record);

  const result: string[] = [];
  for (let offset = 0; offset < days; offset += 1) {
    const day = history.length + offset;
    const open = pool.filter((film) => !dealt.has(film.id));
    const waitingFresh = open.find((film) => film.fresh && !lastSeen.has(film.id));
    let pick: DeckFilm | undefined;
    if (waitingFresh && day - lastFreshDay >= options.freshEveryDays) pick = waitingFresh;
    if (!pick) {
      const shuffled = open
        .map((film) => ({ film, key: hash(`${options.seed}:${cycle}:${film.id}`) }))
        .sort((a, b) => a.key - b.key || a.film.id.localeCompare(b.film.id));
      pick = shuffled.find(({ film }) => day - (lastSeen.get(film.id) ?? -Infinity) > options.minGapDays)?.film
        ?? shuffled.reduce((best, entry) => (lastSeen.get(entry.film.id) ?? -Infinity) < (lastSeen.get(best.film.id) ?? -Infinity) ? entry : best).film;
    }
    result.push(pick.id);
    record(pick.id, day);
  }
  return result;
}
