import type { Movie } from '../../../data/movies';
import { languageName } from '../../../data/movies/languages';
import { translator, type TicketLanguage } from '../../../shared/ui/movie-ticket/language';
import { hintForKey, MAX_HINTS, nextHint, type HintKey } from '../domain/hints';
import { UsherIcon } from './UsherIcon';
import { playHover } from '../../../shared/ui/reel-change/sound';

export function HintPanel({ target, guesses, used, completed, language, onHint }: {
  target: Movie; guesses: readonly Movie[]; used: readonly HintKey[]; completed: boolean; language: TicketLanguage;
  onHint: () => void;
}) {
  const t = translator(language);
  const labels: Record<HintKey, string> = {
    actor: t('Cast member', 'Oyuncu'), releaseYear: t('Year', 'Yıl'), genres: t('Genres', 'Türler'),
    directors: t('Director', 'Yönetmen'), runtimeMinutes: t('Runtime', 'Süre'),
    originalLanguages: t('Language', 'Dil'), productionStudios: t('Studios', 'Stüdyolar'),
  };
  const available = nextHint(target, guesses, used);
  const remaining = Math.max(0, MAX_HINTS - used.length);
  return <section className="live-hints usher-help" aria-label={t('Usher hints', 'Görevli ipuçları')}>
    <div className="usher-call"><button className="usher-ask" type="button" disabled={completed || !available} data-silent onMouseEnter={playHover} onClick={(event) => {
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && typeof event.currentTarget.animate === 'function') event.currentTarget.animate([
        { transform: 'translateY(0) scale(1)' },
        { transform: 'translateY(2px) scale(.985)', offset: .35 },
        { transform: 'translateY(0) scale(1)' },
      ], { duration: 200, easing: 'cubic-bezier(.2,.8,.3,1)' });
      onHint();
    }}><UsherIcon className="usher-ask-icon" /><span className="usher-ask-label">{t('ASK THE USHER', 'GÖREVLİYE SOR')}</span><span className="usher-left" aria-hidden="true">{t(remaining === 1 ? '1 hint left' : `${remaining} hints left`, `${remaining} ipucu kaldı`)}</span><span className="tp-sr-only">{t(remaining === 1 ? '1 hint remaining' : `${remaining} hints remaining`, `${remaining} ipucu kaldı`)}</span></button>
      <p className="usher-policy">{t('Hints don’t increase your guess count.', 'İpuçları tahmin sayını artırmaz.')}</p></div>
    {!completed && <p className="usher-instruction">{remaining === 0 ? t('The usher has shared all three notes. The rest is up to you.', 'Görevli üç notunu da verdi. Gerisi sende.') : !used.includes('actor') ? available ? t('A familiar face first. Then a clue you haven’t found.', 'Önce tanıdık bir yüz. Sonra henüz bulamadığın bir ipucu.') : t('No verified cast note is available for this film.', 'Bu film için doğrulanmış oyuncu notu yok.') : available ? t('The usher has another clue you haven’t matched yet.', 'Görevlide henüz eşleştirmediğin bir ipucu daha var.') : t('You’ve already found every available clue.', 'Mevcut tüm ipuçlarını zaten buldun.')}</p>}
    <ol className="usher-notes" aria-live="polite" aria-relevant="additions">{used.map((key, index) => {
      const hint = hintForKey(target, key);
      if (!hint) return null;
      const limit = key === 'genres' ? 3 : key === 'productionStudios' ? 2 : Infinity;
      const value = Array.isArray(hint.value) ? hint.value.slice(0, limit).map((item) => key === 'originalLanguages' ? languageName(item, language) : item).join(' · ') : key === 'runtimeMinutes' ? `${hint.value} ${t('min', 'dk')}` : String(hint.value);
      return <li key={key} className="usher-note" tabIndex={0}><div className="usher-note-paper">
        <div className="usher-note-main"><div className="usher-note-heading"><span aria-hidden="true">✧</span><span>{index < MAX_HINTS ? t(`USHER’S NOTE ${index + 1}/${MAX_HINTS}`, `GÖREVLİNİN NOTU ${index + 1}/${MAX_HINTS}`) : t('EARLIER NOTE', 'ÖNCEKİ NOT')}</span></div><p className="usher-note-label">{labels[key]}</p><p className="usher-note-value">{value}</p></div>
        <div className="usher-note-stub" aria-hidden="true"><b>{String(index + 1).padStart(2, '0')}</b><span>{t('Usher', 'Görevli')}</span></div>
      </div></li>;
    })}</ol>
  </section>;
}
