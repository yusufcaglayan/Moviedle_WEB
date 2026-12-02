import { describe, expect, it } from 'vitest';
import { ripProgress } from './paper-motion';
import { localizeGuess } from './preview-language';
import { sampleGuesses } from './sample-guesses';
import { admittedPerforation } from './ticket-tear';

describe('admitted perforation', () => {
  it('keeps the full seam connected before the pull', () => {
    const shape = admittedPerforation(0, 900, 128, 480);
    expect(shape.mainEdge.split(' L ').every((point) => point.replace('M ', '').startsWith('1,'))).toBe(true);
    expect(shape.couponEdge.split(' L ').every((point) => point.replace('M ', '').startsWith('0,'))).toBe(true);
  });

  it('opens only teeth above the moving front and leaves those below attached', () => {
    const shape = admittedPerforation(.5, 900, 128, 480);
    const main = shape.mainEdge.replace('M ', '').split(' L ').map((point) => point.split(',').map(Number));
    const coupon = shape.couponEdge.replace('M ', '').split(' L ').map((point) => point.split(',').map(Number));
    expect(main.filter(([, y]) => y! < .5).every(([x]) => x! < 1)).toBe(true);
    expect(coupon.filter(([, y]) => y! < .5).every(([x]) => x! > 0)).toBe(true);
    expect(main.filter(([, y]) => y! >= .5).every(([x]) => x === 1)).toBe(true);
    expect(coupon.filter(([, y]) => y! >= .5).every(([x]) => x === 0)).toBe(true);
  });
});

describe('progressive paper tear', () => {
  it('starts joined, ends detached and clamps the timeline bounds', () => {
    expect(ripProgress(-1)).toBe(0);
    expect(ripProgress(0)).toBe(0);
    expect(ripProgress(1)).toBe(1);
    expect(ripProgress(2)).toBe(1);
  });

  it('never heals or jumps backwards as the rip front advances', () => {
    let previous = 0;
    for (let frame = 0; frame <= 1000; frame++) {
      const progress = ripProgress(frame / 1000);
      expect(progress).toBeGreaterThanOrEqual(previous);
      expect(progress).toBeLessThanOrEqual(1);
      expect(progress - previous).toBeLessThan(.02);
      previous = progress;
    }
  });
});

describe('preview language data isolation', () => {
  it('localizes labels and units without altering the synthetic scores or source samples', () => {
    const original = JSON.stringify(sampleGuesses);
    const english = localizeGuess(sampleGuesses[0]!, 'en');
    expect(english.features.find((field) => field.key === 'runtime')?.value).toBe('148 min');
    expect(english.features.find((field) => field.key === 'directors')?.label).toBe('Director');
    for (const key of ['imdb', 'letterboxd']) {
      expect(english.features.find((field) => field.key === key)?.value).toBe(sampleGuesses[0]!.features.find((field) => field.key === key)?.value);
    }
    expect(JSON.stringify(sampleGuesses)).toBe(original);
  });

  it('preserves Turkish metadata and eight comparison fields', () => {
    const turkish = localizeGuess(sampleGuesses[0]!, 'tr');
    expect(turkish.features).toHaveLength(8);
    expect(turkish.features.find((field) => field.key === 'runtime')?.value).toBe('148 dk');
  });
});
