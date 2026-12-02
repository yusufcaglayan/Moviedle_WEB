import { describe, expect, it } from 'vitest';
import { syntheticMovie, syntheticOther } from '../test-fixtures';
import { hintForKey, nextHint, type HintKey } from './hints';

const target = { ...syntheticMovie, castHints: ['TEST ONLY: Actor A'] };
describe('progressive hints', () => {
  it('always reveals a sourced actor before metadata', () => {
    expect(nextHint(target, [], [])).toEqual({ key: 'actor', value: 'TEST ONLY: Actor A' });
    expect(nextHint(target, [syntheticOther], [])?.key).toBe('actor');
    expect(nextHint({ ...target, castHints: null }, [], [])).toBeNull();
  });
  it('skips a year already found in an incorrect film and reveals only unmatched metadata', () => {
    const wrong = { ...syntheticOther, releaseYear: target.releaseYear, genres: ['Unrelated'] };
    expect(nextHint(target, [wrong], ['actor'])?.key).toBe('genres');
    expect(nextHint(target, [syntheticOther], ['actor'])?.key).toBe('releaseYear');
  });
  it('does not repeat hints, includes partial genre matches, and stops when nothing remains', () => {
    const used: HintKey[] = ['actor', 'releaseYear'];
    const partial = { ...syntheticOther, genres: ['Drama', 'Other'] };
    expect(nextHint(target, [partial], used)?.key).toBe('genres');
    expect(nextHint(target, [syntheticOther], used)).toBeNull();
    expect(nextHint(target, [], ['actor', 'releaseYear', 'genres', 'directors', 'runtimeMinutes', 'productionCountries', 'productionStudios'])).toBeNull();
  });
  it('does not fabricate missing runtime or cast', () => {
    expect(hintForKey({ ...target, runtimeMinutes: null }, 'runtimeMinutes')).toBeNull();
    expect(hintForKey({ ...target, castHints: [] }, 'actor')).toBeNull();
  });
  it('limits the session to three hints even when more unmatched fields remain', () => {
    expect(nextHint(target, [], ['actor', 'releaseYear', 'genres'])).toBeNull();
  });
});
