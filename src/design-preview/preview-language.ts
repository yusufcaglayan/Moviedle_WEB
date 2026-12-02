import { useEffect, useState } from 'react';
import type { SampleGuess } from './sample-guesses';

export type PreviewLanguage = 'en' | 'tr';
const key = 'guessit:design-preview:language';

export function usePreviewLanguage() {
  const [language, updateLanguage] = useState<PreviewLanguage>(() => {
    try { return sessionStorage.getItem(key) === 'tr' ? 'tr' : 'en'; } catch { return 'en'; }
  });
  useEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = language;
    return () => { document.documentElement.lang = previous; };
  }, [language]);
  function setLanguage(next: PreviewLanguage) {
    updateLanguage(next);
    try { sessionStorage.setItem(key, next); } catch { /* The selector still works without storage. */ }
  }
  return { language, setLanguage };
}

export const translator = (language: PreviewLanguage) => (english: string, turkish: string) => language === 'en' ? english : turkish;

const labels: Record<string, string> = { year: 'Year', imdb: 'IMDb', letterboxd: 'Letterboxd', runtime: 'Runtime', genres: 'Genres', directors: 'Director', countries: 'Countries', studios: 'Studios' };
const values: Record<string, string> = {
  'Bilim kurgu · Gerilim': 'Sci-fi · Thriller', 'Dram · Gizem': 'Drama · Mystery', 'Komedi · Suç': 'Comedy · Crime',
  'ABD · Birleşik Krallık': 'USA · UK', ABD: 'USA',
};
export function localizeGuess(guess: SampleGuess, language: PreviewLanguage): SampleGuess {
  if (language === 'tr') return guess;
  return { ...guess, subtitle: 'Every guess brings you closer.', features: guess.features.map((feature) => ({ ...feature, label: labels[feature.key] ?? feature.label, value: values[feature.value] ?? feature.value.replace(' dk', ' min') })) };
}
