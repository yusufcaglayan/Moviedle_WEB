import { useId, useRef } from 'react';
import { translator, type TicketLanguage } from '../../../shared/ui/movie-ticket/language';
import { playClick } from '../../../shared/ui/reel-change/sound';

export function GiveUpControl({ completed, language, onReveal }: { completed: boolean; language: TicketLanguage; onReveal: () => void }) {
  const t = translator(language);
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  return <div className="usher-giveup">
    <button className="usher-giveup-link" type="button" disabled={completed} data-silent onClick={() => { playClick(); dialog.current?.showModal(); }}>{t('Give up?', 'Vazgeç?')}</button>
    <dialog className="usher-reveal-dialog" ref={dialog} aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}>
      <span className="usher-dialog-caption">GUESSIT / BOX OFFICE</span><h2 id={`${id}-title`}>{t('Reveal the answer?', 'Cevap açıklansın mı?')}</h2>
      <p id={`${id}-description`}>{t('This ends today’s game without recording a win. Your guesses and notes stay on your tickets.', 'Bugünkü oyun kazanmış sayılmadan biter. Tahminlerin ve notların biletlerinde kalır.')}</p>
      <form method="dialog"><button type="submit" autoFocus>{t('Keep playing', 'Oynamaya devam et')}</button><button className="usher-confirm-reveal" type="button" disabled={completed} data-silent onClick={() => { playClick(); dialog.current?.close(); onReveal(); }}>{t('Reveal answer', 'Cevabı göster')}</button></form>
    </dialog>
  </div>;
}
