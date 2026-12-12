import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Movie, MovieRepository } from '../../data/movies';
import { AnimatedMovieTicket, type Run } from '../../shared/ui/movie-ticket/AnimatedMovieTicket';
import { translator, useGameLanguage, type TicketLanguage } from '../../shared/ui/movie-ticket/language';
import { movieTicketData } from './components/movie-ticket-data';
import { MovieSearch } from './components/MovieSearch';
import { HintPanel } from './components/HintPanel';
import { GiveUpControl } from './components/GiveUpControl';
import { dayKey, formatCountdown, getDailyPuzzle, millisecondsToNextPuzzle, type DailyManifest, type DailyPuzzle } from './domain/daily';
import { isCompleted, isWon, revealAnswer, submitGuess } from './domain/game';
import { nextHint } from './domain/hints';
import { browserStorage, loadSession, type GameSession } from './session';
import { saveProgress, type ProgressStorage } from './storage';
import './moviedle.css';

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
    <div className="ticket-preview ta-page moviedle" lang={language}><div className="tp-shell">
      <header className="tp-header"><a className="tp-brand" href="/moviedle">guess<span>it</span><span className="tp-brand-period">.</span></a><a className="md-game-link" href="/filmtactoe" aria-label={t('Play FilmTacToe', 'FilmTacToe oyna')} title="FilmTacToe"><FilmTacToeIcon /><span>FilmTacToe</span></a><nav className="tp-language" aria-label={t('Language', 'Dil')}><button aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN</button><button aria-pressed={language === 'tr'} onClick={() => setLanguage('tr')}>TR</button></nav></header>
      <main><section className="tp-intro"><div><span className="tp-eyebrow">{t('THE DAILY FILM PUZZLE', 'GÜNLÜK FİLM BULMACASI')} · {puzzle?.date ?? dayKey(now)}</span><h1>{t('Daily ', 'Günlük ')}<em>Moviedle</em></h1><p className="tp-intro-copy">{t('One film in mind. The clues are on your ticket.', 'Bir film aklımızda. İpuçları biletinde.')}<br />{t('Trust your cinema memory. Take a guess.', 'Sinema hafızana güven. Bir tahmin yap.')}</p></div>
      <div className="tp-session"><span>{t('NEXT SCREENING IN', 'YENİ SEANSA')}</span><strong><time aria-label={t('Time remaining', 'Kalan süre')}>{formatCountdown(millisecondsToNextPuzzle(now))}</time></strong><span>00:00 UTC</span></div></section>
      <p className="live-rating-note">{t('IMDb & Letterboxd: licensed ratings are not available yet. These clues are marked unavailable.', 'IMDb ve Letterboxd: henüz lisanslı puan kaynağı yok. Bu ipuçları veri eksik olarak işaretlenir.')}</p>
      {import.meta.env.DEV && progressStorage === undefined && <p className="live-rules"><a href="/dev/moviedle">{t('Open test playground — reset and replay', 'Test sayfasını aç — sıfırla ve tekrar oyna')}</a></p>}
      {puzzle ? <PuzzleGame key={puzzle.id} puzzle={puzzle} repository={repository} language={language} storage={progressStorage === undefined ? browserStorage() : progressStorage} refreshDay={() => setNow(new Date())} />
        : <p role="status">{t('No puzzle has been published for this date. Please return after the schedule is updated.', 'Bu tarih için bulmaca yayımlanmamış. Takvim güncellendikten sonra tekrar gelin.')}</p>}
      </main><footer className="tp-footer"><span>GUESSIT — FOR THE LOVE OF CINEMA.</span><a href="https://www.wikidata.org/wiki/Wikidata:Licensing">{t('Film metadata: Wikidata · CC0', 'Film verileri: Wikidata · CC0')}</a></footer>
    </div></div>
  );
}

function PuzzleGame({ puzzle, repository, refreshDay, language, storage }: { puzzle: DailyPuzzle; repository: MovieRepository; refreshDay: () => void; language: TicketLanguage; storage: ProgressStorage | null }) {
  const t = translator(language);
  const [runs, setRuns] = useState<ReadonlyMap<string, Run>>(() => new Map());
  const onAnimationComplete = useCallback(() => {}, []);
  const [session, setSession] = useState<GameSession | null>(null);
  const [selected, setSelected] = useState<Movie | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [storageFailed, setStorageFailed] = useState(false);
  useEffect(() => {
    let current = true;
    loadSession(repository, storage, puzzle).then((loaded) => {
      if (current) setSession(loaded);
    }).catch(() => {
      if (current) setError('The game could not be loaded. / Oyun yüklenemedi.');
    });
    return () => { current = false; };
  }, [puzzle, repository, storage]);

  if (error) return <p role="alert">{error}</p>;
  if (!session) return <p role="status">{t('Loading the screening…', 'Seans yükleniyor…')}</p>;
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
  }
  function handleReveal() {
    if (dayKey(new Date()) !== puzzle.date) { refreshDay(); return; }
    if (!session || completed) return;
    const progress = revealAnswer(session.progress, puzzle);
    setSession({ ...session, progress });
    setSelected(null);
    setStorageFailed(!saveProgress(storage, puzzle, progress));
  }
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dayKey(new Date()) !== puzzle.date) { refreshDay(); return; }
    if (!session || !selected) return;
    const result = submitGuess(session.progress, puzzle, selected.id);
    if (!result.ok) {
      setMessage(result.reason === 'duplicate' ? t('You already guessed this film.', 'Bu filmi zaten tahmin ettiniz.') : t('This game is complete.', 'Bu oyun tamamlandı.'));
      return;
    }
    setSession({ ...session, progress: result.progress, guesses: [...session.guesses, selected] });
    setStorageFailed(!saveProgress(storage, puzzle, result.progress));
    setRuns((previous) => new Map(previous).set(selected.id, { id: result.progress.guessIds.length, reducedMotion: false }));
    setSelected(null);
    setMessage(t(`Ticket added: ${selected.title}.`, `${selected.title} tahmini eklendi.`));
  }
  return (
    <>
      <p className="live-rules">{t('Unlimited guesses. Each film can be guessed once.', 'Sınırsız tahmin hakkı. Her film yalnızca bir kez tahmin edilebilir.')}</p>
      <form className="live-search-form" onSubmit={handleSubmit}>
        <MovieSearch key={session.progress.guessIds.length}
          repository={repository} language={language} guessedIds={session.progress.guessIds} disabled={completed} onSelect={setSelected} />
        <button type="submit" disabled={completed || !selected}>{t('Guess', 'Tahmin et')} →</button>
      </form>
      <HintPanel target={session.target} guesses={session.guesses} used={session.progress.hintKeys ?? []} completed={completed} language={language} onHint={handleHint} />
      <p className={won ? 'live-win' : completed ? 'live-reveal' : 'live-status'} role="status" aria-live="polite">{won ? t(`You’re in! ${session.target.title} — found in ${session.progress.guessIds.length} guesses.`, `Tebrikler! ${session.target.title} — ${session.progress.guessIds.length} tahminde bildiniz.`) : completed ? t(`Answer: ${session.target.title} (${session.target.releaseYear}). Answer revealed; no win recorded. Come back for the next screening.`, `Cevap: ${session.target.title} (${session.target.releaseYear}). Cevap açıldı; kazanmış sayılmadın. Yeni seansta tekrar dene.`) : message}</p>
      {storageFailed && <p role="alert">{t('Progress could not be saved. Refreshing may lose recent guesses.', 'İlerleme kaydedilemedi. Yenilerseniz son tahminler kaybolabilir.')}</p>}
      <section className="tp-collection" aria-labelledby="guesses-title">
        <div className="tp-collection-heading"><h2 id="guesses-title">{t('Your ticket collection', 'Bilet koleksiyonun')} <span>{session.progress.guessIds.length}</span></h2></div>
        <p className="live-legend">{t('✓ Match · ≈ Partial genre match · × Mismatch · ? Insufficient data. Arrows point towards the hidden value.', '✓ Eşleşme · ≈ Kısmi tür eşleşmesi · × Uyuşmazlık · ? Veri eksik. Oklar gizli filmin değerine yönelir.')}</p>
        <p className="live-legend">{t('Up to 3 genres and 2 studios are printed. Comparisons use the complete sets.', 'Biletlerde en fazla 3 tür ve 2 stüdyo gösterilir. Karşılaştırma tam kümelerle yapılır.')}</p>
        {session.guesses.length === 0 ? <p className="live-empty">{t('Your first ticket is waiting. Search for a film above.', 'İlk biletin seni bekliyor. Yukarıdan bir film ara.')}</p> : (
          <ol className="live-ticket-list">
            {[...session.guesses].reverse().map((guess, index) => <li key={guess.id}><AnimatedMovieTicket kind={guess.id === session.target.id ? 'correct' : 'wrong'} run={runs.get(guess.id) ?? null} restored={!runs.has(guess.id)} onComplete={onAnimationComplete} language={language} guess={movieTicketData(guess, session.target, session.guesses.length - index, language)} screening={puzzle.date} /></li>)}
          </ol>
        )}
      </section>
      <GiveUpControl completed={completed} language={language} onReveal={handleReveal} />
    </>
  );
}

/** Navbar icon for FilmTacToe: a 3×3 board on a strip of film, with a film-strip X and a reel O. */
function FilmTacToeIcon() {
  return (
    <svg className="md-game-icon" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="30" height="30" rx="5" fill="#16121a" stroke="currentColor" strokeWidth="1.5" />
      {[5, 11, 17, 23].map((y) => <rect key={`l${y}`} x="3" y={y} width="2" height="3" rx=".5" fill="currentColor" />)}
      {[5, 11, 17, 23].map((y) => <rect key={`r${y}`} x="27" y={y} width="2" height="3" rx=".5" fill="currentColor" />)}
      <path d="M13 7v18M19 7v18M8 13h16M8 19h16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity=".7" />
      <path d="M8.6 8.6l3 3M11.6 8.6l-3 3" stroke="#ff4f8b" strokeWidth="2" strokeLinecap="round" />
      <circle cx="22" cy="22" r="2.2" fill="none" stroke="#ff9f1c" strokeWidth="1.6" />
      <circle cx="22" cy="22" r=".6" fill="#ff9f1c" />
    </svg>
  );
}
