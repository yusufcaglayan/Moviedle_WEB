import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { translator, type TicketLanguage } from '../movie-ticket/language';
import { ReelLink } from '../reel-change/ReelLink';
import { playClick, playHover, useSound } from '../reel-change/sound';
import './game-header.css';

type Game = 'moviedle' | 'filmtactoe' | 'box-office' | 'blur-battle' | 'actordle' | 'trivia';
interface Props {
  readonly activeGame: 'moviedle' | 'filmtactoe' | 'box-office' | 'blur-battle' | 'actordle';
  readonly language: TicketLanguage;
  readonly onLanguageChange: (language: TicketLanguage) => void;
  readonly help: ReactNode;
}

function GameIcon({ game }: { game: Game }) {
  return <svg className="gh-game-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {game === 'moviedle' && <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4M10 8l5 4-5 4z" /></>}
    {game === 'filmtactoe' && <><path d="M8.5 3v18M15.5 3v18M3 8.5h18M3 15.5h18" /><path className="gh-ink-pink" d="m3.5 3.5 3 3m0-3-3 3" /><circle className="gh-ink-orange" cx="12" cy="12" r="2" /><path className="gh-ink-pink" d="m17.5 17.5 3 3m0-3-3 3" /></>}
    {game === 'box-office' && <><path d="M3 7h18v4a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM16 7v2m0 3v1m0 3v2M6 4h12" /><path d="M8 11h4m-4 3h3" /></>}
    {game === 'blur-battle' && <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M8 4v16M16 4v16" /><circle cx="12" cy="12" r="3" /><path d="m11 11 2 2m0-2-2 2" /></>}
    {game === 'actordle' && <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="12" cy="10" r="3.2" /><path d="M6.5 21c.8-3.4 3-5.2 5.5-5.2s4.7 1.8 5.5 5.2" /></>}
    {game === 'trivia' && <><path d="M6 3h12v4h3v14H3V7h3zM6 3l3 4m3-4 3 4m3-4 3 4M3 7h18M10 11a2 2 0 1 1 3 1.7c-.7.4-1 1-1 1.8M12 18h.01" /></>}
  </svg>;
}

/** Controls where Enter already does something: leave those alone. */
const INTERACTIVE = 'input, textarea, select, button, a[href], summary, [contenteditable=""], [contenteditable="true"], [role="button"], [role="option"], [role="menuitemradio"], dialog[open]';

/**
 * One delegated listener gives every button, ticket and search field on the page a
 * small click (and a soft hover swish) while the projector sound is on. Components
 * that want a different sound (a stamp on a guess, a rustle on a ticket) still call
 * their own effect; the click below only fires when the element has no data-sound.
 */
function useButtonSounds() {
  useEffect(() => {
    const target = (event: Event) => (event.target instanceof Element ? event.target.closest<HTMLElement>('button, a[href], [role="option"], [role="radio"], input[type="checkbox"], input[type="radio"], summary') : null);
    function onClick(event: MouseEvent) {
      const element = target(event);
      if (!element || element.hasAttribute('data-silent') || (element instanceof HTMLButtonElement && element.disabled)) return;
      playClick();
    }
    function onOver(event: MouseEvent) {
      const element = target(event);
      if (!element || element.hasAttribute('data-silent') || (element instanceof HTMLButtonElement && element.disabled)) return;
      // Only when the pointer really entered this element, not a child of it.
      if (event.relatedTarget instanceof Node && element.contains(event.relatedTarget)) return;
      playHover();
    }
    document.addEventListener('click', onClick);
    document.addEventListener('mouseover', onOver);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('mouseover', onOver);
    };
  }, []);
}

/**
 * Enter anywhere on the page jumps into the game's search box, so nobody has to reach
 * for the mouse between guesses. Only when nothing focused would use the Enter itself.
 */
function useEnterToSearch() {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Enter' || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const focused = document.activeElement;
      if (focused instanceof Element && focused !== document.body && focused.closest(INTERACTIVE)) return;
      if (document.querySelector('dialog[open]')) return;
      const search = [...document.querySelectorAll<HTMLInputElement>('input[role="combobox"], input[type="search"]')]
        .find((input) => !input.disabled && !input.readOnly && input.getClientRects().length > 0);
      if (!search) return;
      event.preventDefault();
      search.focus({ preventScroll: true });
      search.scrollIntoView?.({ block: 'center', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** The same projection-booth navigation on every playable game. */
export function GameHeader({ activeGame, language, onLanguageChange, help }: Props) {
  const t = translator(language);
  const [languageOpen, setLanguageOpen] = useState(false);
  const sound = useSound();
  const helpRef = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEnterToSearch();
  useButtonSounds();
  return <header className="game-header">
    <ReelLink className="gh-brand" to="/moviedle" reelTitle="Moviedle" reel={1}>guessit<span>.</span></ReelLink>
    <nav className="gh-nav" aria-label={t('Games', 'Oyunlar')}>
      <ReelLink to="/moviedle" reelTitle="Moviedle" reel={1} aria-current={activeGame === 'moviedle' ? 'page' : undefined}><GameIcon game="moviedle" /><span>Moviedle</span></ReelLink>
      <ReelLink to="/filmtactoe" reelTitle="FilmTacToe" reel={2} aria-current={activeGame === 'filmtactoe' ? 'page' : undefined}><GameIcon game="filmtactoe" /><span>FilmTacToe</span></ReelLink>
      <ReelLink to="/blur-battle" reelTitle="Blur Battle" reel={3} aria-current={activeGame === 'blur-battle' ? 'page' : undefined}><GameIcon game="blur-battle" /><span>Blur Battle</span></ReelLink>
      <ReelLink to="/box-office" reelTitle="Box Office" reel={4} aria-current={activeGame === 'box-office' ? 'page' : undefined}><GameIcon game="box-office" /><span>Box Office</span></ReelLink>
      <ReelLink to="/actordle" reelTitle="Actordle" reel={5} aria-current={activeGame === 'actordle' ? 'page' : undefined}><GameIcon game="actordle" /><span>Actordle</span></ReelLink>
      <span className="gh-soon" aria-disabled="true" title={t('Coming soon', 'Yakında')}><GameIcon game="trivia" /><span>Trivia</span><small>{t('soon', 'yakında')}</small></span>
    </nav>
    <div className="gh-tools">
      <div className="gh-language" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setLanguageOpen(false); }}
        onKeyDown={(event) => { if (event.key === 'Escape') { setLanguageOpen(false); event.currentTarget.querySelector('button')?.focus(); } }}>
        <button type="button" className="gh-tool gh-language-toggle" aria-label={t('Language', 'Dil')} aria-haspopup="menu" aria-expanded={languageOpen} aria-controls={languageOpen ? `${id}-languages` : undefined} onClick={() => setLanguageOpen((open) => !open)}>
          {language.toUpperCase()}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3 4.5 3 3 3-3" /></svg>
        </button>
        {languageOpen && <div id={`${id}-languages`} className="gh-language-menu" role="menu" aria-label={t('Language', 'Dil')}>
          {(['en', 'tr'] as const).map((code) => <button key={code} type="button" role="menuitemradio" aria-checked={language === code} onClick={() => { onLanguageChange(code); setLanguageOpen(false); }}>{code === 'en' ? 'English' : 'Türkçe'}</button>)}
        </div>}
      </div>
      <button type="button" className="gh-tool" aria-label={t('How to play', 'Nasıl oynanır?')} onClick={() => helpRef.current?.showModal()}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .6-1.5 1.1-1.5 2.5M12 17h.01" /></svg></button>
      <button type="button" className="gh-tool" aria-label={t('Projector sounds', 'Projektör sesleri')} aria-pressed={sound.on} onClick={sound.toggle}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />{sound.on ? <><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /></> : <path d="m16 9.5 5 5m0-5-5 5" />}</svg>
      </button>
    </div>
    <dialog ref={helpRef} className="gh-help" aria-labelledby={`${id}-help-title`}>
      <h2 id={`${id}-help-title`}>{t('How to play', 'Nasıl oynanır?')}</h2>
      <div className="gh-help-content">{help}</div>
      <form method="dialog"><button type="submit">{t('Got it', 'Anladım')}</button></form>
    </dialog>
  </header>;
}
