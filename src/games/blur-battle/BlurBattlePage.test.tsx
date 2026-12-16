import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createLocalMovieRepository } from '../../data/movies';
import { movieCatalog } from '../../data/movies/catalog';
import { blurBattleFilms } from '../../app/blur-battle-services';
import { BlurBattlePage } from './BlurBattlePage';

describe('Blur Battle page', () => {
  it('renders the shared header, the poster game, and a Wikimedia poster', () => {
    const html = renderToStaticMarkup(<BlurBattlePage films={blurBattleFilms} repository={createLocalMovieRepository(movieCatalog)} random={() => .5} />);
    expect(html).toContain('class="blur-battle"');
    expect(html).toContain('Blur <em>Battle</em>');
    expect(html).toContain('href="/blur-battle"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('bb-canvas-shell');
    expect(html).toContain('03 · Blur Battle');
    expect(html).toContain('Attempt 1 of 5');
    expect(html).toContain('Blurred reveal in progress');
    expect(html).toContain('role="combobox"');
    expect(html).toMatch(/<canvas[^>]+width="360"[^>]+height="540"/);
  });

  it('provides a large pool of Wikimedia poster films', () => {
    expect(blurBattleFilms.length).toBeGreaterThan(400);
    for (const film of blurBattleFilms) {
      expect(film.poster).toMatch(/^https:\/\/(upload|thumb)\.wikimedia\.org\//);
    }
  });
});
