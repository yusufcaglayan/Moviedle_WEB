import { describe, expect, it } from 'vitest';
import data from '../../../data/actors/actors.json';
import { callNumber, compareActors, dailyActor, fold, formatCountdown, initials, searchActors, type Actor, type ActorData } from './game';

const typed = data as unknown as ActorData;
const actors = typed.actors;
const find = (name: string) => actors.find((actor) => actor.name === name)!;
const usa = { id: 'Q30', en: 'United States', tr: 'ABD', continents: ['north-america'] };
const base: Actor = { id: 'a', name: 'A', gender: 'male', countries: [usa], birthYear: 1970, alive: true, oscar: 'none', image: '', sitelinks: 1, films: [] };

describe('compareActors', () => {
  it('marks everything correct for the answer itself', () => {
    const star = find('Cillian Murphy');
    expect(compareActors(star, star)).toEqual({ gender: 'correct', nationality: 'correct', birthYear: 'correct', birthDirection: null, status: 'correct', oscar: 'correct' });
  });
  it('uses amber for the same continent, a shared citizenship, near birth years and won vs nominated', () => {
    const answer = { ...base, countries: [{ id: 'Q16', en: 'Canada', tr: 'Kanada', continents: ['north-america'] }, usa] as const, birthYear: 1974, oscar: 'won' as const };
    const result = compareActors({ ...base, oscar: 'nominee' }, answer);
    expect(result.nationality).toBe('partial');
    expect(result.birthYear).toBe('partial');
    expect(result.birthDirection).toBe('up');
    expect(result.oscar).toBe('partial');
  });
  it('compares every citizenship, not one guessed main country', () => {
    const uk = { id: 'Q145', en: 'United Kingdom', tr: 'Birleşik Krallık', continents: ['europe'] };
    expect(compareActors({ ...base, countries: [uk, usa] }, { ...base, countries: [usa, uk] }).nationality).toBe('correct');
    expect(compareActors({ ...base, countries: [usa] }, { ...base, countries: [usa, uk] }).nationality).toBe('partial');
  });
  it('is red when nothing matches', () => {
    const answer: Actor = { ...base, gender: 'female', countries: [{ id: 'Q17', en: 'Japan', tr: 'Japonya', continents: ['asia'] }], birthYear: 1940, alive: false, oscar: 'won' as const };
    expect(compareActors(base, answer)).toMatchObject({ gender: 'incorrect', nationality: 'incorrect', birthYear: 'incorrect', birthDirection: 'down', status: 'incorrect', oscar: 'incorrect' });
  });
});

describe('daily star', () => {
  it('starts at call 1 on launch day and gives everyone the same actor', () => {
    const day = new Date('2026-12-16T05:00:00Z');
    expect(callNumber(day)).toBe(1);
    expect(dailyActor(day, typed).id).toBe(dailyActor(new Date('2026-12-16T23:59:00Z'), typed).id);
    expect(dailyActor(new Date('2026-12-17T00:00:00Z'), typed).id).not.toBe(dailyActor(day, typed).id);
  });
  it('only picks recognisable actors with catalog films', () => {
    expect(typed.daily.length).toBeGreaterThan(300);
    for (const id of typed.daily) expect(typed.actors.find((actor) => actor.id === id)?.films.length).toBeGreaterThanOrEqual(2);
  });
});

describe('search and helpers', () => {
  it('finds actors without accents and puts the famous one first', () => {
    expect(searchActors(actors, 'penelope', new Set())[0]?.name).toBe('Penélope Cruz');
    expect(searchActors(actors, 'leo', new Set())[0]?.name).toBe('Leonardo DiCaprio');
    expect(searchActors(actors, 'vince', new Set())[0]?.name).toBe('Vince Vaughn');
    expect(searchActors(actors, 'leonardo', new Set([find('Leonardo DiCaprio').id])).map((actor) => actor.name)).not.toContain('Leonardo DiCaprio');
  });
  it('folds, abbreviates and formats', () => {
    expect(fold('  Zoë  Saldaña ')).toBe('zoe saldana');
    expect(initials('Jean-Claude Van Damme')).toBe('J. C. V. D.');
    expect(formatCountdown(3_723_000)).toBe('01:02:03');
  });
});
