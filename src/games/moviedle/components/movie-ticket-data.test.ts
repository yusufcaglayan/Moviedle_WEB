import { describe, expect, it } from 'vitest';
import { movieCatalog } from '../../../data/movies/catalog';
import { movieTicketData } from './movie-ticket-data';
import { syntheticMovie } from '../test-fixtures';

describe('real metadata to ticket', () => {
  it('limits printed genres/studios in source order but compares their complete sets', () => {
    const movie = { ...syntheticMovie, genres: ['A', 'B', 'C', 'D'], productionStudios: ['First', 'Second', 'Third'] };
    const target = { ...movie, genres: ['A', 'B', 'C', 'Different'], productionStudios: ['Third'] };
    const ticket = movieTicketData(movie, target, 1, 'en');
    expect(ticket.features.find((field) => field.key === 'genres')).toMatchObject({ value: 'A · B · C (+1)', status: 'partial' });
    expect(ticket.features.find((field) => field.key === 'productionStudios')).toMatchObject({ value: 'First · Second (+1)', status: 'match' });
    expect(movie.genres).toHaveLength(4);
  });
  it('prints sourced runtime variants without treating an unresolved version as a comparable duration', () => {
    const movie = { ...syntheticMovie, runtimeMinutes: null, runtimeVariants: [120, 150] };
    const runtime = movieTicketData(movie, syntheticMovie, 1, 'en').features.find((field) => field.key === 'runtimeMinutes');
    expect(runtime).toMatchObject({ value: '120–150 min (versions)', status: 'unknown' });
    expect(runtime?.direction).toBeUndefined();
  });
  it('shows eight fields with separate unavailable ratings and no synthetic replacements', () => {
    const movie = { ...movieCatalog.find((movie) => movie.id === 'Q1367548')!, imdbRating: null, letterboxdRating: null };
    const ticket = movieTicketData(movie, movie, 1, 'en');
    expect(ticket.title).toBe(movie.title);
    expect(ticket.features).toHaveLength(8);
    for (const key of ['imdbRating', 'letterboxdRating']) {
      expect(ticket.features.find((field) => field.key === key)).toMatchObject({ value: 'Unavailable', status: 'unknown' });
    }
    expect(ticket.features.find((field) => field.key === 'runtimeMinutes')?.value).toBe('101 min');
    expect(movieTicketData(movie, movie, 1, 'tr').features.find((field) => field.key === 'runtimeMinutes')?.value).toBe('101 dk');
  });
});
