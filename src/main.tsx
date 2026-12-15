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

async function finalizeCatalog(): Promise<void> {
  if (!import.meta.env.DEV) return;
  try {
    const response = await fetch('/api/omdb-finalize', { method: 'POST', keepalive: true });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
  } catch (error) {
    console.error('Katalog puanları kalıcı hale getirilemedi:', error);
  }
}

registerReelNavigator(async (to) => {
  await finalizeCatalog();
  await router.navigate(to);
});

if (import.meta.env.DEV) {
  window.addEventListener('pagehide', () => {
    if (!navigator.sendBeacon('/api/omdb-finalize')) {
      console.error('Katalog puanları kalıcı hale getirilemedi.');
    }
  });
}

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
