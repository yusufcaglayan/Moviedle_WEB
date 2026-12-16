import { useEffect } from 'react';
import { translator, useGameLanguage } from '../shared/ui/movie-ticket/language';
import './not-found.css';

/** A wrong address: the same dark cinema look as the games, with a way back. */
export function NotFound() {
  const { language } = useGameLanguage();
  const t = translator(language);
  useEffect(() => { document.title = `${t('Page not found', 'Sayfa bulunamadı')} · GuessIt`; }, [t]);
  return (
    <main className="not-found" lang={language}>
      <a className="nf-brand" href="/">guessit<span>.</span></a>
      <p className="nf-code" aria-hidden="true">REEL 404</p>
      <h1>{t('This reel is missing', 'Bu makara kayıp')}</h1>
      <p>{t('The page you are looking for is not showing here.', 'Aradığın sayfa bu salonda gösterimde değil.')}</p>
      <a className="nf-back" href="/">{t('Back to the games', 'Oyunlara dön')}</a>
    </main>
  );
}
