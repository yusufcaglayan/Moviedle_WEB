export const DAILY_TIME_ZONE = 'UTC';

export interface DailyPuzzle {
  readonly id: string;
  readonly date: string;
  readonly movieId: string;
}
export type DailyManifest = Readonly<Record<string, DailyPuzzle>>;

export function dayKey(now: Date): string {
  return now.toISOString().slice(0, 10);
}

export function getDailyPuzzle(now: Date, manifest: DailyManifest): DailyPuzzle | null {
  return manifest[dayKey(now)] ?? null;
}

export function millisecondsToNextPuzzle(now: Date): number {
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) - now.getTime();
}

export function formatCountdown(milliseconds: number): string {
  const total = Math.max(0, Math.ceil(milliseconds / 1000));
  return [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60]
    .map((value) => String(value).padStart(2, '0')).join(':');
}
