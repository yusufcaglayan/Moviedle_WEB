import { describe, expect, it } from 'vitest';
import { createLocalMovieRepository } from '../../data/movies';
import { letterboxdRating, parseMovie } from '../../data/movies/movie';
import { getDailyPuzzle } from './domain/daily';
import { loadSession } from './session';
import { saveProgress, storageKey, type ProgressStorage } from './storage';
import { syntheticMovie, syntheticOther, syntheticPuzzle as puzzle } from './test-fixtures';

const repository = createLocalMovieRepository([syntheticMovie, syntheticOther]);
function memoryStorage(): ProgressStorage {
  const map = new Map<string, string>();
  return { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => { map.set(key, value); } };
}

describe('oturum yükleme', () => {
  it('yenilemede film ID değerlerini repository üzerinden geri yükler', async () => {
    const storage = memoryStorage();
    saveProgress(storage, puzzle, { puzzleId: puzzle.id, guessIds: [syntheticOther.id] });
    const session = await loadSession(repository, storage, puzzle);
    expect(session.guesses).toEqual([syntheticOther]);
    expect(session.target.id).toBe(puzzle.movieId);
  });

  it('katalog sırasının değişmesi günlük filmi değiştirmez', async () => {
    const reversed = createLocalMovieRepository([syntheticOther, syntheticMovie]);
    expect((await loadSession(repository, null, puzzle)).target).toEqual((await loadSession(reversed, null, puzzle)).target);
  });

  it('UTC gün değişiminde eski tahminler yeni güne taşınmaz', async () => {
    const storage = memoryStorage();
    saveProgress(storage, puzzle, { puzzleId: puzzle.id, guessIds: [syntheticOther.id] });
    const next = { id: 'next-puzzle', date: '2026-11-06', movieId: syntheticOther.id };
    const manifest = { [puzzle.date]: puzzle, [next.date]: next };
    const today = getDailyPuzzle(new Date('2026-11-06T00:00:00Z'), manifest);
    if (!today) throw new Error('Manifest eksik');
    const session = await loadSession(repository, storage, today);
    expect(session.target.id).toBe(syntheticOther.id);
    expect(session.guesses).toEqual([]);
    expect((await loadSession(repository, storage, puzzle)).guesses).toEqual([syntheticOther]);
  });

  it('saklanan bilinmeyen film ID değerleriyle güvenli şekilde yeniden başlar', async () => {
    const storage = memoryStorage();
    storage.setItem(storageKey(puzzle), JSON.stringify({ version: 1, puzzleId: puzzle.id, guessIds: ['not-in-catalog'] }));
    expect((await loadSession(repository, storage, puzzle)).progress.guessIds).toEqual([]);
  });

  it('manifestteki film yoksa sessizce başka film seçmez', async () => {
    await expect(loadSession(repository, null, { ...puzzle, movieId: 'missing' })).rejects.toThrow('katalogda bulunamadı');
  });

  it('günün hedefinin eksik Letterboxd puanını yüklerken mevcut IMDb puanını yeniden sorgulamaz', async () => {
    const target = parseMovie({
      ...syntheticMovie,
      id: 'Q123',
      title: 'Daily target',
      imdbRating: 8.4,
      letterboxdRating: null,
      externalIds: { imdb: 'tt1234567', tmdb: null },
    });
    let hydrationCalls = 0;
    const hydratedRepository = createLocalMovieRepository([target], async (candidate) => {
      hydrationCalls += 1;
      return {
        ...candidate,
        letterboxdRating: letterboxdRating(4.2),
        ratingSources: {
          imdb: candidate.ratingSources?.imdb ?? null,
          letterboxd: {
            provider: 'Letterboxd',
            rating: 4.2,
            url: 'https://letterboxd.com/film/daily-target/',
            retrievedAt: '2026-12-15T00:00:00.000Z',
            license: 'Letterboxd Terms of Use',
          },
        },
      };
    });

    const session = await loadSession(hydratedRepository, null, { ...puzzle, movieId: target.id });
    expect(session.target.letterboxdRating).toBe(4.2);
    expect(session.target.imdbRating).toBe(8.4);
    expect(hydrationCalls).toBe(1);
  });
});
