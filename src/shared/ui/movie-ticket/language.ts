import { useEffect, useState } from 'react';
export type TicketLanguage = 'en' | 'tr';
export const translator = (language: TicketLanguage) => (english: string, turkish: string) => language === 'en' ? english : turkish;
export function useGameLanguage() {
  const [language, update] = useState<TicketLanguage>(() => { try { return localStorage.getItem('guessit:language') === 'tr' ? 'tr' : 'en'; } catch { return 'en'; } });
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  function setLanguage(next: TicketLanguage) { update(next); try { localStorage.setItem('guessit:language', next); } catch { /* Optional preference. */ } }
  return { language, setLanguage };
}
