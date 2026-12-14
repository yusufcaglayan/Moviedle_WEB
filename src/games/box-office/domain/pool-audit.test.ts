import { describe, expect, it } from 'vitest';
import { boxOfficeFilms } from '../../../app/box-office-services';
import { MAX_YEAR_GAP, pickNext } from './game';

describe('real pool', () => {
  it('every pair in long runs is released at most 10 years apart, with few repeats', () => {
    let pairs = 0;
    let repeats = 0;
    for (let run = 0; run < 200; run++) {
      const seen = new Set<string>();
      let current = pickNext(boxOfficeFilms, null, seen);
      seen.add(current.id);
      for (let step = 0; step < 40; step++) {
        const next = pickNext(boxOfficeFilms, current, seen);
        expect(Math.abs(next.releaseYear! - current.releaseYear!)).toBeLessThanOrEqual(MAX_YEAR_GAP);
        if (seen.has(next.id)) repeats++;
        seen.add(next.id);
        pairs++;
        current = next;
      }
    }
    expect(repeats / pairs).toBeLessThan(0.02);
  });
});
