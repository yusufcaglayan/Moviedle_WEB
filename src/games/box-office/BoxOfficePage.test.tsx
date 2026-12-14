import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { boxOfficeFilms } from '../../app/box-office-services';
import { BoxOfficePage } from './BoxOfficePage';

describe('Box Office page', () => {
  it('shows a known film with its gross, a challenger with Higher/Lower, and a hidden film waiting on the right', () => {
    const html = renderToStaticMarkup(<BoxOfficePage films={boxOfficeFilms} random={() => 0.5} />);
    expect(html.match(/class="bo-card /g)).toHaveLength(3);
    expect(html).toContain('bo-card-known');
    expect(html).toContain('bo-card-challenger');
    expect(html).toContain('bo-card-incoming');
    expect(html.match(/bo-figure-value/g)).toHaveLength(1);
    expect(html).toContain('Higher');
    expect(html).toContain('Lower');
    expect(html).toContain('href="/box-office"');
    expect(html).toContain('aria-current="page"');
    expect(html).toMatch(/<img src="https:\/\/(upload|thumb)\.wikimedia\.org\//);
  });

  it('has enough well-known films with a worldwide gross and a poster', () => {
    expect(boxOfficeFilms.length).toBeGreaterThan(400);
    const titles = boxOfficeFilms.map((film) => film.title);
    for (const title of ['Avatar', 'Titanic', 'The Dark Knight', 'Inception']) expect(titles).toContain(title);
    for (const film of boxOfficeFilms) {
      expect(film.worldwideGrossUsd).toBeGreaterThanOrEqual(5_000_000);
      expect(film.poster).toMatch(/^https:\/\/(upload|thumb)\.wikimedia\.org\//);
    }
    const avatar = boxOfficeFilms.find((film) => film.title === 'Avatar' && film.releaseYear === 2009)!;
    expect(avatar.worldwideGrossUsd).toBeGreaterThan(2_700_000_000);
  });
});
