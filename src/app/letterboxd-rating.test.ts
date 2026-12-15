import { describe, expect, it } from 'vitest';
import { letterboxdPageUrls, parseLetterboxdJsonLd, toLetterboxdSlug } from './letterboxd-rating';

describe('Letterboxd JSON-LD', () => {
  it('parses a CDATA-wrapped aggregate rating', () => {
    const html = `<script type="application/ld+json">
      /* <![CDATA[ */
      {"@context":"https://schema.org","@type":"Movie","name":"The Shawshank Redemption","dateCreated":"1994-09-10","aggregateRating":{"@type":"AggregateRating","ratingValue":4.6,"bestRating":5}}
      /* ]]> */
    </script>`;
    expect(parseLetterboxdJsonLd(html, 'The Shawshank Redemption', 1994)).toBe(4.6);
  });

  it('rejects a wrong title or release year', () => {
    const html = '<script type="application/ld+json">{"@type":"Movie","name":"Other Film","dateCreated":"1995-01-01","aggregateRating":{"ratingValue":4.2}}</script>';
    expect(parseLetterboxdJsonLd(html, 'The Shawshank Redemption', 1994)).toBeNull();
  });

  it('creates a Letterboxd-compatible title slug', () => {
    expect(toLetterboxdSlug('L’Étranger')).toBe('letranger');
    expect(toLetterboxdSlug('The Shawshank Redemption')).toBe('the-shawshank-redemption');
  });

  it('tries the year-suffixed URL before the base URL', () => {
    expect(letterboxdPageUrls('Fjord', 2026)).toEqual([
      'https://letterboxd.com/film/fjord-2026/',
      'https://letterboxd.com/film/fjord/',
    ]);
  });
});
