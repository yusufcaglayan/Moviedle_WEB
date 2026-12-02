import type { ProgressStorage } from '../games/moviedle/storage';

/** All sandbox keys are disjoint from daily keys; no clear() or remove-all action. */
export function createPlaygroundStorage(base: ProgressStorage | null): ProgressStorage {
  const memory = new Map<string, string>();
  return {
    getItem: (key) => {
      if (memory.has(key)) return memory.get(key) ?? null;
      try { return base?.getItem(`guessit:playground:${key}`) ?? null; } catch { return null; }
    },
    setItem: (key, value) => {
      memory.set(key, value);
      try { base?.setItem(`guessit:playground:${key}`, value); } catch { /* Test controls still work in memory. */ }
    },
  };
}
