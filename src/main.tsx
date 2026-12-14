import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { createBrowserRouter } from 'react-router';
import { routes } from './app/routes';
import { registerReelNavigator } from './shared/ui/reel-change/reel-change';
import './shared/design-system/styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Uygulama kök elementi bulunamadı.');

const router = createBrowserRouter(routes);
registerReelNavigator((to) => router.navigate(to));

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
