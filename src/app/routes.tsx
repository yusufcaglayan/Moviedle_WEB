import type { RouteObject } from 'react-router';
import { App } from './App';
import { NotFound } from './NotFound';

export const routes: RouteObject[] = [
  { path: '/', element: <App /> },
  { path: '/moviedle', element: <App /> },
  {
    path: '/filmtactoe',
    hydrateFallbackElement: <p role="status">FilmTacToe…</p>,
    lazy: async () => ({ Component: (await import('./CinemaGridRoute')).CinemaGridRoute }),
  },
  {
    path: '/box-office',
    hydrateFallbackElement: <p role="status">Box Office…</p>,
    lazy: async () => ({ Component: (await import('./BoxOfficeRoute')).BoxOfficeRoute }),
  },
  {
    path: '/blur-battle',
    hydrateFallbackElement: <p role="status">Blur Battle…</p>,
    lazy: async () => ({ Component: (await import('./BlurBattleRoute')).BlurBattleRoute }),
  },
  {
    path: '/actordle',
    hydrateFallbackElement: <p role="status">Actordle…</p>,
    lazy: async () => ({ Component: (await import('./ActordleRoute')).ActordleRoute }),
  },
  // Old name of FilmTacToe; kept so earlier links still work.
  {
    path: '/cinema-grid',
    hydrateFallbackElement: <p role="status">FilmTacToe…</p>,
    lazy: async () => ({ Component: (await import('./CinemaGridRoute')).CinemaGridRoute }),
  },
  ...(import.meta.env.DEV ? [
    {
      path: '/dev/moviedle',
      hydrateFallbackElement: <p role="status">Test playground loading…</p>,
      lazy: async () => ({ Component: (await import('../design-preview/MoviedlePlayground')).MoviedlePlayground }),
    },
    {
      path: '/design-preview/ticket-animations',
      hydrateFallbackElement: <p role="status">Animasyon prototipi hazırlanıyor…</p>,
      lazy: async () => ({ Component: (await import('../design-preview/TicketAnimationPreview')).TicketAnimationPreview }),
    },
    {
      path: '/design-preview/ticket-stack',
      hydrateFallbackElement: <p role="status">Tasarım önizlemesi hazırlanıyor…</p>,
      lazy: async () => ({ Component: (await import('../design-preview/TicketPreview')).TicketStackPreview }),
    },
    {
      path: '/design-preview/ticket-ledger',
      hydrateFallbackElement: <p role="status">Tasarım önizlemesi hazırlanıyor…</p>,
      lazy: async () => ({ Component: (await import('../design-preview/TicketPreview')).TicketLedgerPreview }),
    },
  ] : []),
  { path: '*', element: <NotFound /> },
];
