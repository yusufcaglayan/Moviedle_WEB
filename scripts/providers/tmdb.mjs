/** Import-time adapter only. Never import this module into the Vite application. */
export function createTmdbAdapter({ token = process.env.TMDB_READ_ACCESS_TOKEN, fetcher = fetch, pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms)) } = {}) {
  let lastRequest = 0;
  let queue = Promise.resolve();
  async function details(id) {
    if (!token) throw new Error('TMDB_READ_ACCESS_TOKEN is required; do not use a VITE_ variable.');
    if (!/^\d+$/.test(String(id))) throw new Error('Invalid TMDB movie ID.');
    const wait = Math.max(0, 300 - (Date.now() - lastRequest));
    if (wait) await pause(wait);
    for (let attempt = 0; attempt < 3; attempt++) {
      lastRequest = Date.now();
      const response = await fetcher(`https://api.themoviedb.org/3/movie/${id}?append_to_response=credits,alternative_titles&language=en-US`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, signal: AbortSignal.timeout(30000),
      });
      if (response.status === 429) {
        const header = response.headers.get('retry-after');
        const seconds = header === null ? 10 : /^\d+$/.test(header) ? Number(header) : Math.max(0, (Date.parse(header) - Date.now()) / 1000);
        if (!Number.isFinite(seconds) || seconds > 60 || attempt === 2) throw new Error('TMDB rate limit: retry later.');
        await pause(seconds * 1000);
        continue;
      }
      if (!response.ok) throw new Error(`TMDB HTTP ${response.status}`);
      const data = await response.json();
      if (data.id !== Number(id) || typeof data.title !== 'string') throw new Error('Invalid TMDB details response.');
      const names = (values) => Array.isArray(values) && values.length && values.every((v) => typeof v.name === 'string' && v.name.trim()) ? [...new Set(values.map((v) => v.name.trim()))] : null;
      return {
        externalId: String(data.id), title: data.title, originalTitle: data.original_title || null,
        castHints: data.credits?.cast?.length ? data.credits.cast.slice(0, 1).map((person) => person.original_name ?? person.name).filter((name) => typeof name === 'string' && name.trim()) : null,
        aliases: [...new Set([data.original_title, ...(data.alternative_titles?.titles ?? []).map((v) => v.title)].filter((v) => typeof v === 'string' && v.trim()))],
        releaseYear: /^\d{4}-\d{2}-\d{2}$/.test(data.release_date ?? '') ? Number(data.release_date.slice(0, 4)) : null,
        runtimeMinutes: Number.isInteger(data.runtime) && data.runtime > 0 ? data.runtime : null,
        genres: names(data.genres), directors: names(data.credits?.crew?.filter((v) => v.job === 'Director')),
        productionCountries: names(data.production_countries), productionStudios: names(data.production_companies),
        // vote_average is a TMDB rating, never an IMDb or Letterboxd score.
        imdbRating: null, letterboxdRating: null, ratingSources: { imdb: null, letterboxd: null },
        source: { provider: 'TMDB', url: `https://www.themoviedb.org/movie/${id}`, retrievedAt: new Date().toISOString(), license: 'TMDB API terms; non-commercial attribution or separate commercial agreement' },
      };
    }
  }
  return {
    findById(id) {
      const pending = queue.then(() => details(id));
      queue = pending.then(() => {}, () => {});
      return pending;
    },
  };
}
