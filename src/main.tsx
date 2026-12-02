import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { createBrowserRouter } from 'react-router';
import { routes } from './app/routes';
import './shared/design-system/styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Uygulama kök elementi bulunamadı.');

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={createBrowserRouter(routes)} />
  </StrictMode>,
);
