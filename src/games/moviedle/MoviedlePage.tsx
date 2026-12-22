import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import type { Movie, MovieRepository } from '../../data/movies';
import { ClueTicket, type TicketRun as Run } from './components/ClueTicket';
import { UsherIcon } from './components/UsherIcon';
import { translator, useGameLanguage, type TicketLanguage } from '../../shared/ui/movie-ticket/language';
import { movieTicketData } from './components/movie-ticket-data';
import { ClueStrip } from './components/ClueStrip';
import { MovieSearch } from './components/MovieSearch';
import { GameHeader } from '../../shared/ui/game-header/GameHeader';
import { HintPanel } from './components/HintPanel';
import { GiveUpControl } from './components/GiveUpControl';
import { TicketInfo } from './components/TicketInfo';
import { dayKey, formatCountdown, getDailyPuzzle, millisecondsToNextPuzzle, type DailyManifest, type DailyPuzzle } from './domain/daily';
import { isCompleted, isWon, revealAnswer, submitGuess } from './domain/game';
import { MAX_HINTS, nextHint } from './domain/hints';
import { browserStorage, loadSession, type GameSession } from './session';
import { saveProgress, storageKey, type ProgressStorage } from './storage';
import { playFlashlight, playHover, playRustle, playStamp, playTear } from '../../shared/ui/reel-change/sound';
// Page base (box sizing, film grain, screen-reader helper) shared with the ticket previews.
import '../../shared/ui/movie-ticket/ticket-preview.css';
import './moviedle.css';

/** "Dec 16, 2026" / "16 Ara 2026" for a YYYY-MM-DD screening day. */
function screeningDate(day: string, language: TicketLanguage): string {
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return day;
  return new Intl.DateTimeFormat(language === 'tr' ? 'tr-TR' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(date);
}

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** Scroll the newest ticket into the band left free by the sticky header and the docked guess box. */
function revealNewest(deck: HTMLElement | null, slot: HTMLElement | null, behavior: ScrollBehavior) {
  const ticket = deck?.querySelector<HTMLElement>('.is-front');
  if (!ticket) return;
  const header = document.querySelector('.game-header');
  const sticky = header && getComputedStyle(header).position === 'sticky';
  const gap = 14;
  const top = (sticky ? header.getBoundingClientRect().bottom : 0) + (slot?.offsetHeight ?? 0) + 18 + gap;
  const bottom = window.innerHeight - gap;
  const rect = ticket.getBoundingClientRect();
  // Slightly overlapping the clear band is not reason enough to move the page again.
  if (rect.top >= top - 64 && rect.bottom <= bottom + 8) return;
  // If the ticket is taller than the free band (a full ticket on a short
  // screen), its heading goes under the overlay: that still shows its clues.
  const offset = rect.bottom <= bottom ? rect.top - top : rect.bottom - bottom;
  window.scrollBy({ top: offset, behavior });
}

export interface MoviedlePageProps { repository: MovieRepository; manifest: DailyManifest; progressStorage?: ProgressStorage | null }

export function MoviedlePage({ repository, manifest, progressStorage }: MoviedlePageProps) {
  const { language, setLanguage } = useGameLanguage();
  const t = translator(language);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const interval = window.setInterval(refresh, 1000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  const puzzle = getDailyPuzzle(now, manifest);
  return (
    <div className="ticket-preview ta-page moviedle" lang={language}>
      <GameHeader activeGame="moviedle" language={language} onLanguageChange={setLanguage} help={<ol>
        <li>{t('Search for a film and select it from the list, then submit your guess.', 'Bir film ara, listeden seç ve tahminini gönder.')}</li>
        <li>{t('Compare the clues on your ticket. Arrows point towards the hidden value.', 'Biletindeki ipuçlarını karşılaştır. Oklar gizli filmin değerine yönelir.')}</li>
        <li>{t('Ask the usher for up to three hints. You have unlimited guesses.', 'Görevliden en fazla üç ipucu alabilirsin. Tahmin hakkın sınırsız.')}</li>
        <li>{t('Find the daily film to win. A new screening starts at 00:00 UTC.', 'Günlük filmi bul ve kazan. Yeni seans 00:00 UTC’de başlar.')}</li>
      </ol>} />
      <main className="md-main">
        <section className="md-intro">
          <span className="md-eyebrow">{t('Daily cinema deduction', 'Günlük sinema bulmacası')}{puzzle && <> · Moviedle #{Object.keys(manifest).filter((date) => date <= puzzle.date).length}</>} · {screeningDate(puzzle?.date ?? dayKey(now), language)}</span>
          <h1 className="md-title">{t('Daily ', 'Günlük ')}<em>Moviedle</em></h1>
          <p className="md-sub">{t('One film to find. Use the clues from your ticket collection to guess today’s hidden movie.', 'Bulunacak tek bir film var. Bilet koleksiyonundaki ipuçlarıyla bugünün gizli filmini tahmin et.')}</p>
          <div className="md-session" role="timer" aria-label={t('Next screening', 'Yeni seans')}>
            <span className="md-session-label">{t('Next screening in', 'Yeni seansa')}</span>
            <strong><time aria-label={t('Time remaining', 'Kalan süre')}>{formatCountdown(millisecondsToNextPuzzle(now))}</time></strong>
            <span className="md-session-stub">00:00 UTC</span>
          </div>
        </section>
        {import.meta.env.DEV && progressStorage === undefined && <p className="md-dev-link"><a href="/dev/moviedle">{t('Open test playground', 'Test sayfasını aç')}</a>{puzzle && <button type="button" onClick={() => {
          // DEV only: forget today's progress on this device so the daily game can be replayed.
          try { window.localStorage.removeItem(storageKey(puzzle)); } catch { /* storage blocked */ }
          window.location.reload();
        }}>{t('Reset today’s game (dev)', 'Bugünkü oyunu sıfırla (test)')}</button>}</p>}
        {puzzle ? <PuzzleGame key={puzzle.id} puzzle={puzzle} repository={repository} language={language} storage={progressStorage === undefined ? browserStorage() : progressStorage} refreshDay={() => setNow(new Date())} />
          : <p className="md-empty-day" role="status">{t('No puzzle has been published for this date. Please return after the schedule is updated.', 'Bu tarih için bulmaca yayımlanmamış. Takvim güncellendikten sonra tekrar gelin.')}</p>}
      </main>
      <footer className="md-footer"><span>guessit. — {t('for the love of cinema', 'sinema sevgisiyle')}</span><a href="https://www.wikidata.org/wiki/Wikidata:Licensing">{t('Film metadata: Wikidata · CC0', 'Film verileri: Wikidata · CC0')}</a></footer>
    </div>
  );
}

function PuzzleGame({ puzzle, repository, refreshDay, language, storage }: { puzzle: DailyPuzzle; repository: MovieRepository; refreshDay: () => void; language: TicketLanguage; storage: ProgressStorage | null }) {
  const t = translator(language);
  const [runs, setRuns] = useState<ReadonlyMap<string, Run>>(() => new Map());
  const onAnimationComplete = useCallback(() => {}, []);
  const [session, setSession] = useState<GameSession | null>(null);
  const [selected, setSelected] = useState<Movie | null>(null);
  const [hydrating, setHydrating] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [storageFailed, setStorageFailed] = useState(false);
  const loaded = session !== null;
  const completedNow = session ? isCompleted(session.progress, puzzle) : false;
  const slot = useRef<HTMLDivElement>(null);
  // Older tickets lie folded to one row; the player can open any of them.
  const [opened, setOpened] = useState<ReadonlySet<string>>(() => new Set());
  const toggleTicket = (id: string) => setOpened((previous) => {
    const next = new Set(previous);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  const [docked, setDocked] = useState(false);
  const [tucked, setTucked] = useState(false);
  const quietUntil = useRef(0);
  const deckRef = useRef<HTMLOListElement>(null);
  // Once the guess box scrolls away under the header it docks there, so a new
  // guess never needs a scroll back up. The slot keeps its height meanwhile.
  useEffect(() => {
    const element = slot.current;
    if (!loaded || completedNow || !element) { setDocked(false); setTucked(false); return; }
    let height = 0;
    let lastY = window.scrollY;
    const update = () => {
      // On phones the header scrolls away; the box then docks at the very top.
      const headerBottom = Math.max(0, document.querySelector('.game-header')?.getBoundingClientRect().bottom ?? 0);
      const rect = element.getBoundingClientRect();
      if (!element.classList.contains('is-docked')) height = rect.height;
      const past = rect.top + height < headerBottom + 8;
      element.style.minHeight = past ? `${height}px` : '';
      element.style.setProperty('--md-dock-top', `${headerBottom + 10}px`);
      element.classList.toggle('is-docked', past);
      // Phones: while scrolling down through the tickets the docked box tucks
      // away; scrolling up, focusing it, or a fresh guess brings it back.
      const y = window.scrollY;
      const phone = window.matchMedia?.('(max-width: 760px)').matches ?? false;
      const tuck = past && phone && !element.contains(document.activeElement)
        && performance.now() >= quietUntil.current && y > lastY + 8;
      element.classList.toggle('is-tucked', tuck);
      if (Math.abs(y - lastY) > 8) lastY = y;
      setDocked(past);
      setTucked(tuck);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      element.classList.remove('is-docked', 'is-tucked');
      element.style.minHeight = '';
    };
  }, [loaded, completedNow]);
  // A fresh guess adds a ticket at the bottom of the deck. The tear motion first
  // puts the new ticket in the middle of the screen; once it has landed, scroll so
  // the newest ticket sits fully in view, clear of the docked guess box.
  const guessesLength = session?.guesses.length ?? 0;
  useEffect(() => {
    if (guessesLength === 0) return;
    const reduce = reducedMotion();
    const timer = window.setTimeout(() => {
      revealNewest(deckRef.current, slot.current, reduce ? 'auto' : 'smooth');
    }, reduce ? 0 : 1450);
    return () => window.clearTimeout(timer);
  }, [guessesLength]);
  useEffect(() => {
    let current = true;
    loadSession(repository, storage, puzzle).then((loaded) => {
      if (current) setSession(loaded);
    }).catch(() => {
      if (current) setError('The game could not be loaded. / Oyun yüklenemedi.');
    });
    return () => { current = false; };
  }, [puzzle, repository, storage]);

  if (error) return <p className="md-empty-day" role="alert">{error}</p>;
  if (!session) return <p className="md-empty-day" role="status">{t('Loading the screening…', 'Seans yükleniyor…')}</p>;
  const completed = isCompleted(session.progress, puzzle);
  const won = isWon(session.progress, puzzle);
  function handleHint() {
    if (dayKey(new Date()) !== puzzle.date) { refreshDay(); return; }
        if (!session || completed) return;
    const hint = nextHint(session.target, session.guesses, session.progress.hintKeys ?? []);
    if (!hint) return;
    const progress = { ...session.progress, hintKeys: [...(session.progress.hintKeys ?? []), hint.key] };
    setSession({ ...session, progress });
    setStorageFailed(!saveProgress(storage, puzzle, progress));
    playFlashlight();
    window.setTimeout(playRustle, 130);
  }
  function handleReveal() {
    if (dayKey(new Date()) !== puzzle.date) { refreshDay(); return; }
    if (!session || completed) return;
    const progress = revealAnswer(session.progress, puzzle);
    setSession({ ...session, progress });
    setSelected(null);
    setStorageFailed(!saveProgress(storage, puzzle, progress));
  }
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dayKey(new Date()) !== puzzle.date) { refreshDay(); return; }
    if (!session || !selected || hydrating) return;
    setHydrating(true);
    try {
      const needsHydration = selected.imdbRating === null || selected.letterboxdRating === null;
      const guess = needsHydration ? await repository.findById(selected.id) ?? selected : selected;
      const result = submitGuess(session.progress, puzzle, guess.id);
      if (!result.ok) {
        setMessage(result.reason === 'duplicate' ? t('You already guessed this film.', 'Bu filmi zaten tahmin ettiniz.') : t('This game is complete.', 'Bu oyun tamamlandı.'));
        return;
      }
      quietUntil.current = event.timeStamp + 1500;
      setSession({ ...session, progress: result.progress, guesses: [...session.guesses, guess] });
      setStorageFailed(!saveProgress(storage, puzzle, result.progress));
      setRuns((previous) => new Map(previous).set(guess.id, { id: result.progress.guessIds.length, reducedMotion: false }));
      setSelected(null);
      setMessage(t(`Ticket added: ${guess.title}.`, `${guess.title} tahmini eklendi.`));
      // The ticket lands with a thump: stamp, then the paper ripping as it tears.
      playStamp();
      window.setTimeout(playTear, 130);
    } finally {
      setHydrating(false);
    }
  }
  // Phones: the keyboard covers the lower half of the screen. Typing happens in the
  // docked box at the top, whose clue strip repeats the newest ticket, so dock it first.
  function dockForTyping() {
    const element = slot.current;
    if (!element || !window.matchMedia?.('(max-width: 760px)').matches) return;
    element.classList.remove('is-tucked');
    if (element.classList.contains('is-docked')) return;
    const header = document.querySelector('.game-header');
    const headerBottom = header && getComputedStyle(header).position === 'sticky' ? header.getBoundingClientRect().bottom : 0;
    const rect = element.getBoundingClientRect();
    window.scrollBy({ top: rect.bottom - headerBottom + 4, behavior: 'instant' });
  }
  const hintsUsed = Math.min(session.progress.hintKeys?.length ?? 0, MAX_HINTS);
  const guessCount = session.progress.guessIds.length;
  return (
    <div className={`md-layout${won ? ' is-won' : completed ? ' is-revealed' : ''}`}>
      <section className="md-panel md-play" aria-labelledby="md-panel-title">
        <header className="md-panel-head">
          <h2 id="md-panel-title">{t('Current screening', 'Şu anki seans')}</h2>
          <span className="md-panel-chip">{won ? t('Found', 'Bulundu') : completed ? t('Revealed', 'Açıklandı') : t(`Guess ${guessCount + 1}`, `Tahmin ${guessCount + 1}`)}</span>
        </header>
        <div className="md-panel-body">
                <div className={`md-guess-slot${tucked ? ' is-tucked' : ''}`} ref={slot} onFocus={(event) => { if (event.target instanceof HTMLInputElement) dockForTyping(); }}><form className={`md-guess live-search-form${docked ? ' is-docked' : ''}`} onSubmit={handleSubmit}>
          {docked && session.guesses.length > 0 && <ClueStrip language={language}
            ticket={movieTicketData(session.guesses.at(-1)!, session.target, session.guesses.length, language)} />}
          <MovieSearch key={session.progress.guessIds.length}
            repository={repository} language={language} guessedIds={session.progress.guessIds} disabled={completed || hydrating} onSelect={setSelected} />
          <button className={`md-submit${selected ? ' is-ready' : ''}`} type="submit" disabled={completed || hydrating || !selected}
            onMouseEnter={playHover}>{t('Cast guess', 'Tahmin et')}</button>
        </form></div>
        <p className="md-rules">{t('Unlimited guesses. Each film can be guessed once.', 'Sınırsız tahmin hakkı. Her film yalnızca bir kez tahmin edilebilir.')}</p>
        {won ? <div className="md-result md-result-win" role="status" aria-live="polite"><small>{t('Film found', 'Film bulundu')}</small>{session.target.title}<span>{t(`Found in ${guessCount} guesses. See you at the next screening.`, `${guessCount} tahminde bildin. Yeni seansta görüşürüz.`)}</span></div>
          : completed ? <div className="md-result" role="status" aria-live="polite"><small>{t('Answer revealed', 'Cevap açıklandı')}</small>{session.target.title} ({session.target.releaseYear})<span>{t('No win recorded. Come back for the next screening.', 'Kazanmış sayılmadın. Yeni seansta tekrar dene.')}</span></div>
          : <p className={`md-toast${message ? ' is-visible' : ''}`} role="status" aria-live="polite">{message}</p>}
        {storageFailed && <p className="md-toast md-toast-error is-visible" role="alert">{t('Progress could not be saved. Refreshing may lose recent guesses.', 'İlerleme kaydedilemedi. Yenilerseniz son tahminler kaybolabilir.')}</p>}
        <section className="md-usher" aria-labelledby="md-usher-title">
          <div className="md-usher-head">
            <UsherIcon />
            <div>
              <h2 id="md-usher-title">{t('Ask the usher', 'Görevliye sor')}</h2>
              <p>{t(`Need direction? Ask the usher for a clue (${MAX_HINTS - hintsUsed} of ${MAX_HINTS} hints remaining).`, `Yön mü lazım? Görevliden ipucu iste (${MAX_HINTS} ipucundan ${MAX_HINTS - hintsUsed} kaldı).`)}</p>
            </div>
          </div>
          <HintPanel target={session.target} guesses={session.guesses} used={session.progress.hintKeys ?? []} completed={completed} language={language} onHint={handleHint} />
        </section>
        <section className="md-stats" aria-labelledby="md-stats-title">
          <h2 id="md-stats-title">{t('Today’s screening stats', 'Bugünkü seans')}</h2>
          <dl>
            <div><dt>{t('Guesses', 'Tahmin')}</dt><dd>{guessCount}</dd></div>
            <div><dt>{t('Hints', 'İpucu')}</dt><dd>{hintsUsed}<small>/{MAX_HINTS}</small></dd></div>
            <div><dt>{t('Status', 'Durum')}</dt><dd className="md-stat-state">{won ? t('Found', 'Bulundu') : completed ? t('Revealed', 'Açıklandı') : t('Playing', 'Oyunda')}</dd></div>
          </dl>
        </section>
        <GiveUpControl completed={completed} language={language} onReveal={handleReveal} />
        </div>
      </section>
      <section className="md-collection" aria-labelledby="guesses-title">
        <div className="md-collection-head">
          <h2 id="guesses-title">{t('Your ticket collection', 'Bilet koleksiyonun')}</h2>
          <span>{t(`${guessCount} collected`, `${guessCount} bilet`)}{!completed && <> · {t('Unlimited attempts', 'Sınırsız hak')}</>}</span>
        </div>
        {session.guesses.length === 0 ? <div className="md-empty"><span aria-hidden="true">ADMIT ONE</span><p>{t('Your first ticket is waiting. Search for a film above.', 'İlk biletin seni bekliyor. Yukarıdan bir film ara.')}</p></div> : (<>
                    <ol ref={deckRef} className="md-deck" style={{ '--count': session.guesses.length } as CSSProperties}>
            {session.guesses.map((guess, index) => {
              const depth = session.guesses.length - 1 - index;
              const ticket = movieTicketData(guess, session.target, index + 1, language);
              const open = depth === 0 || opened.has(guess.id);
              return <li key={guess.id} className={depth === 0 ? 'is-front' : open ? 'is-open' : undefined} style={{ '--depth': depth } as CSSProperties}
                onMouseEnter={() => playRustle(depth === 0 ? .7 : 1)}>
                <ClueTicket kind={guess.id === session.target.id ? 'correct' : 'wrong'} variant={open ? 'full' : depth > 4 ? 'strip' : 'compact'}
                  run={runs.get(guess.id) ?? null} restored={!runs.has(guess.id)} onComplete={onAnimationComplete} language={language} guess={ticket} screening={puzzle.date}
                  overlay={depth === 0 ? <TicketInfo language={language} /> : undefined} />
                {depth > 0 && <button type="button" className="md-deck-toggle" aria-expanded={open} onClick={() => toggleTicket(guess.id)}
                  aria-label={open ? t(`Fold ticket ${ticket.number}, ${guess.title}`, `${ticket.number} numaralı bileti katla: ${guess.title}`) : t(`Show every clue on ticket ${ticket.number}, ${guess.title}`, `${ticket.number} numaralı biletin tüm ipuçlarını göster: ${guess.title}`)} />}
              </li>;
            })}
          </ol>
          {session.guesses.length > 1 && <p className="md-deck-help">{t('Click an earlier ticket to see all of its clues.', 'Tüm ipuçlarını görmek için eski bir bilete tıkla.')}</p>}
        </>)}
      </section>
    </div>
  );
}
