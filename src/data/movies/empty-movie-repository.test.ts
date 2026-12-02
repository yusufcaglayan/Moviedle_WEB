import { describe, expect, it } from 'vitest';
import { createEmptyMovieRepository } from './empty-movie-repository';

describe('boş film adaptörünün sözleşmesi', () => {
  it('film bulunamadığında null döndürür', async () => {
    await expect(createEmptyMovieRepository().findById('missing')).resolves.toBeNull();
  });

  it('normal ve boş aramalarda boş sonuç döndürür', async () => {
    const repository = createEmptyMovieRepository();
    await expect(repository.searchByTitle('example')).resolves.toEqual([]);
    await expect(repository.searchByTitle('')).resolves.toEqual([]);
  });
});
