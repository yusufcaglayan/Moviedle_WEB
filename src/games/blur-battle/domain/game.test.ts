import { describe, expect, it } from 'vitest';
import { isCorrectGuess, pickFilm, pixelCount, type BlurBattleFilm } from './game';

const films: readonly BlurBattleFilm[] = [
  { id: 'one', title: 'Avatar', poster: 'https://upload.wikimedia.org/avatar.jpg', wikipedia: 'https://en.wikipedia.org/wiki/Avatar' },
  { id: 'two', title: 'Titanic', poster: 'https://upload.wikimedia.org/titanic.jpg', wikipedia: 'https://en.wikipedia.org/wiki/Titanic' },
];

describe('Blur Battle domain', () => {
  it('uses the five requested pixel-count stages', () => {
    expect([0, 1, 2, 3, 4].map(pixelCount)).toEqual([18, 24, 30, 36, 42]);
  });

  it('matches the selected movie by stable ID', () => {
    expect(isCorrectGuess('Q24871', 'Q24871')).toBe(true);
    expect(isCorrectGuess('Q44578', 'Q24871')).toBe(false);
  });

  it('picks a film from the pool using the supplied random value', () => {
    expect(pickFilm(films, () => 0).id).toBe('one');
    expect(pickFilm(films, () => .99).id).toBe('two');
  });
});
