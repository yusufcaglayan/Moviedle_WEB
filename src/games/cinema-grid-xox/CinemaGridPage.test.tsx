import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createLocalMovieRepository } from '../../data/movies';
import { movieCatalog } from '../../data/movies/catalog';
import { CinemaGridPage } from './CinemaGridPage';
import { buildCategories } from './domain/categories';

describe('FilmTacToe page', () => {
  it('renders a 3×3 board with category headers, both seats and the answer form', () => {
    const html = renderToStaticMarkup(<CinemaGridPage repository={createLocalMovieRepository(movieCatalog)} movies={movieCatalog} categories={buildCategories(movieCatalog)} seed={7} />);
    expect(html.match(/role="gridcell"/g)).toHaveLength(9);
    expect(html.match(/role="columnheader"/g)).toHaveLength(3);
    expect(html.match(/role="rowheader"/g)).toHaveLength(3);
    expect(html).toContain('Mr. Pink: pick an empty square first');
    expect(html).toContain('cg-player-x');
    expect(html).toContain('cg-player-o');
    expect(html).toContain('FilmTacToe');
    expect(html).not.toContain('XOX');
    expect(html).toContain('YOUR TURN');
    expect(html).toContain('Type a film title');
    expect(html).not.toContain('role="listbox"');
    expect(html).not.toContain('ticket');
  });
});
