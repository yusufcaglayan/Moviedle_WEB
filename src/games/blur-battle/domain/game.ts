export interface BlurBattleFilm {
  readonly id: string;
  readonly title: string;
  readonly poster: string;
  readonly wikipedia: string;
  readonly releaseYear?: number | null;
}

export const PIXEL_COUNTS = [18, 24, 30, 36, 42] as const;

export function pixelCount(stage: number): number {
  return PIXEL_COUNTS[Math.min(Math.max(0, stage), PIXEL_COUNTS.length - 1)] ?? 42;
}

export function isCorrectGuess(guessId: string, answerId: string): boolean {
  return guessId === answerId;
}

export function pickFilm(films: readonly BlurBattleFilm[], random: () => number = Math.random): BlurBattleFilm {
  if (!films.length) throw new Error('Blur Battle pool is empty.');
  return films[Math.floor(random() * films.length) % films.length]!;
}

export function playablePool(films: readonly BlurBattleFilm[]): BlurBattleFilm[] {
  return films.filter((film) => film.title.trim().length > 0 && /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(film.poster));
}
