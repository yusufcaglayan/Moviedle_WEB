import { access, readFile, rename, writeFile } from 'node:fs/promises';
import type { IncomingMessage } from 'node:http';
import { defineConfig, loadEnv, type Plugin } from 'vite';

const catalogUrl = new URL('./src/data/movies/catalog/movies.json', import.meta.url);
const catalogTempUrl = new URL('./src/data/movies/catalog/movies.json.tmp', import.meta.url);
let catalogWriteQueue = Promise.resolve();
let catalogFinalizeQueue = Promise.resolve();

type CatalogMovie = {
  id: string;
  externalIds?: { imdb?: string | null };
  imdbRating?: number | null;
  letterboxdRating?: number | null;
  ratingSources?: {
    imdb?: object | null;
    letterboxd?: object | null;
  };
};

type RatingProvider = {
  key: 'imdb' | 'letterboxd';
  field: 'imdbRating' | 'letterboxdRating';
  provider: 'IMDb' | 'Letterboxd';
  license: string;
};

const ratingProviders: Record<RatingProvider['key'], RatingProvider> = {
  imdb: { key: 'imdb', field: 'imdbRating', provider: 'IMDb', license: 'OMDb API Terms' },
  letterboxd: { key: 'letterboxd', field: 'letterboxdRating', provider: 'Letterboxd', license: 'Letterboxd Terms of Use' },
};

async function readCatalogForUpdate(): Promise<CatalogMovie[]> {
  try {
    return JSON.parse(await readFile(catalogTempUrl, 'utf8')) as CatalogMovie[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return JSON.parse(await readFile(catalogUrl, 'utf8')) as CatalogMovie[];
  }
}

async function persistRating(
  provider: RatingProvider,
  rating: number,
  url: string,
  lookup: { imdbId?: string; movieId?: string },
): Promise<void> {
  const movies = await readCatalogForUpdate();
  const movie = lookup.imdbId
    ? movies.find((entry) => entry.externalIds?.imdb === lookup.imdbId)
    : movies.find((entry) => entry.id === lookup.movieId);
  if (!movie) throw new Error(`Katalogda ${lookup.imdbId ?? lookup.movieId} bulunamadı.`);

  const retrievedAt = new Date().toISOString();
  movie[provider.field] = rating;
  movie.ratingSources = {
    ...movie.ratingSources,
    [provider.key]: {
      provider: provider.provider,
      rating,
      url,
      retrievedAt,
      license: provider.license,
    },
  };

  await writeFile(catalogTempUrl, `${JSON.stringify(movies, null, 2)}\n`);
}

function queueRatingPersistence(
  provider: RatingProvider,
  rating: number,
  url: string,
  lookup: { imdbId?: string; movieId?: string },
): Promise<void> {
  const operation = catalogWriteQueue.then(async () => await persistRating(provider, rating, url, lookup));
  catalogWriteQueue = operation.catch(() => undefined);
  return operation;
}

async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 8192) throw new Error('İstek gövdesi çok büyük.');
  }
  return JSON.parse(body);
}

function finalizeCatalogWrite(): Promise<void> {
  const operation = catalogFinalizeQueue.then(async () => {
    await catalogWriteQueue;
    try {
      await access(catalogTempUrl);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
      throw error;
    }
    await rename(catalogTempUrl, catalogUrl);
  });
  catalogFinalizeQueue = operation.catch(() => undefined);
  return operation;
}

function omdbApiPlugin(apiKey: string): Plugin {
  return {
    name: 'omdb-api',
    async configureServer(server) {
      await finalizeCatalogWrite();
      server.httpServer?.once('close', () => {
        void finalizeCatalogWrite().catch((error: unknown) => {
          console.error('Katalog puanları kalıcı hale getirilemedi:', error);
        });
      });
      server.middlewares.use('/api/omdb-finalize', async (request, response, next) => {
        if (request.method !== 'POST') {
          next();
          return;
        }

        try {
          await finalizeCatalogWrite();
          response.statusCode = 204;
          response.end();
        } catch (error) {
          console.error('Katalog puanları kalıcı hale getirilemedi:', error);
          response.statusCode = 500;
          response.end(JSON.stringify({ error: 'Katalog puanları kalıcı hale getirilemedi.' }));
        }
      });
      server.middlewares.use('/api/omdb-rating', async (request, response, next) => {
        if (request.method !== 'GET') {
          next();
          return;
        }

        const imdbId = new URL(request.url ?? '', 'http://localhost').searchParams.get('i');
        if (!imdbId || !/^tt\d+$/.test(imdbId)) {
          response.statusCode = 400;
          response.end(JSON.stringify({ error: 'Geçersiz IMDb ID.' }));
          return;
        }

        if (!apiKey) {
          response.statusCode = 500;
          response.end(JSON.stringify({ error: 'OMDB_API_KEY tanımlı değil.' }));
          return;
        }

        try {
          const omdbUrl = new URL('https://www.omdbapi.com/');
          omdbUrl.searchParams.set('apikey', apiKey);
          omdbUrl.searchParams.set('i', imdbId);

          const omdbResponse = await fetch(omdbUrl);
          const data = await omdbResponse.json() as {
            Response?: string;
            Error?: string;
            imdbRating?: string;
          };

          if (!omdbResponse.ok || data.Response === 'False') {
            response.statusCode = 502;
            response.end(JSON.stringify({ error: data.Error ?? 'OMDb isteği başarısız.' }));
            return;
          }

          const rating = data.imdbRating === 'N/A' ? null : Number(data.imdbRating);
          if (rating !== null && (!Number.isFinite(rating) || rating < 0 || rating > 10)) {
            response.statusCode = 502;
            response.end(JSON.stringify({ error: 'OMDb geçersiz IMDb puanı döndürdü.' }));
            return;
          }
          if (rating !== null) {
            await queueRatingPersistence(ratingProviders.imdb, rating, 'https://www.omdbapi.com/', { imdbId });
          }

          response.setHeader('Content-Type', 'application/json');
          response.end(JSON.stringify({
            rating: Number.isFinite(rating) ? rating : null,
          }));
        } catch {
          response.statusCode = 502;
          response.end(JSON.stringify({ error: 'OMDb isteği başarısız.' }));
        }
      });
      server.middlewares.use('/api/letterboxd-rating', async (request, response, next) => {
        if (request.method !== 'POST') {
          next();
          return;
        }

        let input: unknown;
        try {
          input = await readJsonBody(request);
        } catch {
          response.statusCode = 400;
          response.end(JSON.stringify({ error: 'Geçersiz JSON gövdesi.' }));
          return;
        }
        if (!input || typeof input !== 'object') {
          response.statusCode = 400;
          response.end(JSON.stringify({ error: 'Geçersiz Letterboxd puanı.' }));
          return;
        }
        const { id, rating, url } = input as { id?: unknown; rating?: unknown; url?: unknown };
        if (typeof id !== 'string' || !/^Q\d+$/.test(id)
          || typeof rating !== 'number' || !Number.isFinite(rating) || rating < 0 || rating > 5
          || typeof url !== 'string') {
          response.statusCode = 400;
          response.end(JSON.stringify({ error: 'Geçersiz Letterboxd puanı.' }));
          return;
        }
        try {
          const pageUrl = new URL(url);
          if (pageUrl.protocol !== 'https:' || pageUrl.hostname !== 'letterboxd.com' || !pageUrl.pathname.startsWith('/film/')) {
            throw new Error('Geçersiz Letterboxd URL.');
          }
        } catch {
          response.statusCode = 400;
          response.end(JSON.stringify({ error: 'Geçersiz Letterboxd URL.' }));
          return;
        }

        try {
          await queueRatingPersistence(ratingProviders.letterboxd, rating, url, { movieId: id });
          response.statusCode = 204;
          response.end();
        } catch (error) {
          console.error('Letterboxd puanı kalıcı hale getirilemedi:', error);
          response.statusCode = 500;
          response.end(JSON.stringify({ error: 'Letterboxd puanı kalıcı hale getirilemedi.' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [omdbApiPlugin(env.OMDB_API_KEY?.trim() ?? '')],
    server: {
      proxy: {
        '/api/letterboxd-proxy': {
          target: 'https://letterboxd.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/letterboxd-proxy/, ''),
        },
      },
    },
  };
});
