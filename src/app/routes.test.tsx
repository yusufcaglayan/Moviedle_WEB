import { renderToStaticMarkup } from 'react-dom/server';
import { createMemoryRouter, matchRoutes } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it } from 'vitest';
import { routes } from './routes';

describe('uygulama yönlendirmesi', () => {
  it('ana sayfayı React Router üzerinden render eder', () => {
    const router = createMemoryRouter(routes, { initialEntries: ['/'] });
    try {
      const html = renderToStaticMarkup(<RouterProvider router={router} />);
      expect(html).toContain('Daily ');
      expect(html).toContain('Moviedle</em>');
      expect(html).not.toContain('SAMPLE DATA');
      expect(html).toContain('00:00 UTC');
    } finally {
      router.dispose();
    }
  });

  it('Moviedle rotasını sunar, bilinmeyen ve gelecek oyun yollarını yakalar', () => {
    expect(matchRoutes(routes, '/moviedle')?.at(-1)?.route.path).toBe('/moviedle');
    for (const path of ['/missing', '/time-attack']) {
      expect(matchRoutes(routes, path)?.at(-1)?.route.path).toBe('*');
    }
  });
  it('serves Cinema Grid XOX on its own route', () => {
    expect(matchRoutes(routes, '/filmtactoe')?.at(-1)?.route.path).toBe('/filmtactoe');
    expect(matchRoutes(routes, '/cinema-grid')?.at(-1)?.route.path).toBe('/cinema-grid');
  });
  it('serves Actordle on its own route', () => {
    expect(matchRoutes(routes, '/actordle')?.at(-1)?.route.path).toBe('/actordle');
  });
  it('serves Blur Battle on its own route', () => {
    expect(matchRoutes(routes, '/blur-battle')?.at(-1)?.route.path).toBe('/blur-battle');
  });
  it('provides a separate development playground route', () => {
    expect(matchRoutes(routes, '/dev/moviedle')?.at(-1)?.route.path).toBe('/dev/moviedle');
  });
});
