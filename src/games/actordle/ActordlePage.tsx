import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { translator, useGameLanguage, type TicketLanguage } from '../../shared/ui/movie-ticket/language';
import { GameHeader } from '../../shared/ui/game-header/GameHeader';
import { GameBadge } from '../../shared/ui/game-header/GameBadge';
import { playStamp } from '../../shared/ui/reel-change/sound';
import {
  FILM_CLUE_AFTER, INITIALS_CLUE_AFTER, callNumber, compareActors, dailyActor, dayKey, formatCountdown, initials,
  millisecondsToNextCall, nationalityText, searchActors, type Actor, type ActorData, type Match,
} from './domain/game';
import { playCurtain, playFanfare, playTileFlips, playUnlock } from './sound';
import './actordle.css';

interface Props {
  readonly data: ActorData;
  /** Fixed clock for tests. */
  readonly now?: () => Date;
}

export const GAME_NAME = 'Actordle';
/** Seconds between tiles turning over, and how long one turn takes. */
const TILE_STEP = .3;
const TILE_TURN = .55;
const TILES = 5;
const REVEAL_MS = ((TILES) * TILE_STEP + TILE_TURN) * 1000;

interface Saved { readonly guesses: readonly string[]; readonly gaveUp: boolean }
interface Stats { readonly streak: number; readonly best: number; readonly lastDay: string | null }
const progressKey = (day: string) => `guessit:actordle:${day}`;
const STATS_KEY = 'guessit:actordle:stats';
const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function load<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? { ...fallback, ...JSON.parse(raw) } as T : fallback; } catch { return fallback; }
}
function store(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* optional */ } }

function Portrait({ actor, language }: { actor: Actor; language: TicketLanguage }) {
  const [failed, setFailed] = useState(false);
  return failed
    ? <span className="ad-portrait-fallback" aria-hidden="true">{initials(actor.name).replace(/\./g, '')}</span>
    : <img src={actor.image} alt={language === 'tr' ? `${actor.name} portresi` : `Portrait of ${actor.name}`} loading="lazy" draggable={false} referrerPolicy="no-referrer" onError={() => setFailed(true)} />;
}

const MARK: Record<Match, string> = { correct: 'M5 12.5 9.5 17 19 7.5', partial: 'M6 12h12', incorrect: 'M7 7l10 10M17 7 7 17' };
function Mark({ match }: { match: Match }) {
  return <svg className="ad-mark" viewBox="0 0 24 24" aria-hidden="true"><path d={MARK[match]} /></svg>;
}
function Arrow({ up }: { up: boolean }) {
  return <svg className="ad-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d={up ? 'M12 19V5m-6 6 6-6 6 6' : 'M12 5v14m-6-6 6 6 6-6'} /></svg>;
}

function ActorSearch({ actors, guessed, disabled, language, onGuess }: {
  actors: readonly Actor[]; guessed: ReadonlySet<string>; disabled: boolean; language: TicketLanguage; onGuess: (actor: Actor) => void;
}) {
  const t = translator(language);
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const options = useMemo(() => searchActors(actors, query, guessed), [actors, query, guessed]);
  const expanded = open && options.length > 0 && !disabled;

  function pick(actor: Actor | undefined) {
    if (!actor || disabled) return;
    onGuess(actor);
    setQuery('');
    setActive(0);
    setOpen(false);
    inputRef.current?.focus({ preventScroll: true });
  }
  function submit(event: FormEvent) { event.preventDefault(); pick(options[active] ?? options[0]); }
  function keys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      setActive((index) => options.length ? (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length : 0);
    } else if (event.key === 'Escape') setOpen(false);
  }

  return (
    <form className="ad-search" onSubmit={submit} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <label className="ad-visually-hidden" htmlFor={`${id}-input`}>{t('Search an actor', 'Oyuncu ara')}</label>
      <div className="ad-search-field">
        <svg className="ad-search-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
        <input ref={inputRef} id={`${id}-input`} type="search" role="combobox" autoComplete="off" spellCheck={false}
          placeholder={t('Search an actor…', 'Bir oyuncu ara…')} value={query} disabled={disabled}
          aria-autocomplete="list" aria-expanded={expanded} aria-controls={`${id}-list`}
          aria-activedescendant={expanded && options[active] ? `${id}-${options[active].id}` : undefined}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); setActive(0); }}
          onFocus={() => setOpen(true)} onKeyDown={keys} />
        <ul id={`${id}-list`} className="ad-options" role="listbox" aria-label={t('Actors', 'Oyuncular')} hidden={!expanded}>
          {options.map((actor, index) => (
            <li key={actor.id} id={`${id}-${actor.id}`} role="option" aria-selected={index === active}
              onPointerDown={(event) => event.preventDefault()} onPointerMove={() => setActive(index)} onClick={() => pick(actor)}>
              <span className="ad-option-face"><Portrait actor={actor} language={language} /></span>
              <span className="ad-option-name">{actor.name}</span>
              <span className="ad-option-meta">{nationalityText(actor, language)} · {actor.birthYear}</span>
            </li>
          ))}
        </ul>
      </div>
      <button type="submit" className="ad-guess" disabled={disabled || !options.length}>{t('Guess', 'Tahmin')}</button>
    </form>
  );
}

const systemClock = () => new Date();

export function ActordlePage({ data, now: clock = systemClock }: Props) {
  const [now, setNow] = useState(clock);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(clock()), 1000);
    return () => window.clearInterval(timer);
  }, [clock]);
  // A new day starts a fresh board.
  return <ActordleDay key={dayKey(now)} data={data} now={now} />;
}

function ActordleDay({ data, now }: { data: ActorData; now: Date }) {
  const { language, setLanguage } = useGameLanguage();
  const t = translator(language);
  const day = dayKey(now);
  const answer = useMemo(() => dailyActor(new Date(`${day}T12:00:00Z`), data), [day, data]);
  const byId = useMemo(() => new Map(data.actors.map((actor) => [actor.id, actor])), [data]);
  const [saved, setSaved] = useState<Saved>(() => load(progressKey(day), { guesses: [], gaveUp: false }));
  const [stats, setStats] = useState<Stats>(() => load(STATS_KEY, { streak: 0, best: 0, lastDay: null }));
  /** The row turning over right now (not on rows restored after a reload). */
  const [fresh, setFresh] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<{ film: boolean; initials: boolean }>({ film: false, initials: false });
  const [confirmGiveUp, setConfirmGiveUp] = useState(false);
  const resultRef = useRef<HTMLElement>(null);

  const guesses = useMemo(() => saved.guesses.map((id) => byId.get(id)).filter((actor): actor is Actor => !!actor), [saved.guesses, byId]);
  const guessed = useMemo(() => new Set(saved.guesses), [saved.guesses]);
  const won = guessed.has(answer.id);
  const done = won || saved.gaveUp;
  const revealing = fresh !== null;
  /** While the winning row is still turning over, keep the result card back. */
  const showResult = done && !revealing;
  const tries = guesses.length;

  useEffect(() => { document.title = `${GAME_NAME} · GuessIt`; }, []);
  useEffect(() => { if (showResult && fresh === null) resultRef.current?.scrollIntoView?.({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' }); }, [showResult, fresh]);

  function save(next: Saved) { setSaved(next); store(progressKey(day), next); }
  function record(result: 'win' | 'loss') {
    if (stats.lastDay === day) return;
    const yesterday = dayKey(new Date(Date.parse(day) - 86_400_000));
    const streak = result === 'win' ? (stats.lastDay === yesterday && stats.streak > 0 ? stats.streak + 1 : 1) : 0;
    const next = { streak, best: Math.max(stats.best, streak), lastDay: day };
    setStats(next); store(STATS_KEY, next);
  }

  function guess(actor: Actor) {
    if (done || revealing || guessed.has(actor.id)) return;
    const next = { ...saved, guesses: [...saved.guesses, actor.id] };
    save(next);
    const motion = !reducedMotion();
    setFresh(actor.id);
    playTileFlips(Array.from({ length: TILES }, (_, index) => motion ? (index + .5) * TILE_STEP : 0));
    const correct = actor.id === answer.id;
    if (correct) record('win');
    const after = motion ? REVEAL_MS : 0;
    if (correct) { playFanfare(after / 1000); }
    else if (next.guesses.length === FILM_CLUE_AFTER || next.guesses.length === INITIALS_CLUE_AFTER) playUnlock(after / 1000);
    window.setTimeout(() => setFresh((current) => current === actor.id ? null : current), after + (correct && motion ? 450 : 0));
  }

  function giveUp() {
    if (!confirmGiveUp) { setConfirmGiveUp(true); return; }
    setConfirmGiveUp(false);
    save({ ...saved, gaveUp: true });
    record('loss');
    playCurtain();
  }

  /** DEV only: forget today's guesses on this device so the daily star can be played again. */
  function resetToday() {
    try { window.localStorage.removeItem(progressKey(day)); } catch { /* storage blocked */ }
    window.location.reload();
  }

  const label = { correct: t('right', 'doğru'), partial: t('close', 'yakın'), incorrect: t('wrong', 'yanlış') };
  const genderText = (actor: Actor) => actor.gender === 'male' ? t('Male', 'Erkek') : t('Female', 'Kadın');
  const statusText = (actor: Actor) => actor.alive ? t('Alive', 'Hayatta') : t('Deceased', 'Vefat etti');
  const oscarText = (actor: Actor) => actor.oscar === 'won' ? t('Winner', 'Kazandı') : actor.oscar === 'nominee' ? t('Nominee', 'Aday') : t('None', 'Yok');
  const film = answer.films[0];
  const filmText = film ? `${language === 'tr' ? film.trTitle : film.title}${film.year ? ` (${film.year})` : ''}` : '—';
  const filmUnlocked = tries >= FILM_CLUE_AFTER || done;
  const initialsUnlocked = tries >= INITIALS_CLUE_AFTER || done;
  const triesText = (count: number) => language === 'tr' ? `${count} TAHMİN` : `${count} ${count === 1 ? 'TRY' : 'TRIES'}`;
  const columns = [t('Actor', 'Oyuncu'), t('Gender', 'Cinsiyet'), t('Nationality', 'Uyruk'), t('Birth year', 'Doğum yılı'), t('Status', 'Durum'), t('Oscar', 'Oscar')];

  const row = (actor: Actor, take: number) => {
    const result = compareActors(actor, answer);
    const tiles: { key: string; match: Match; text: string; extra?: ReactNode }[] = [
      { key: 'gender', match: result.gender, text: genderText(actor) },
      { key: 'nationality', match: result.nationality, text: nationalityText(actor, language) },
      { key: 'birth', match: result.birthYear, text: String(actor.birthYear), extra: result.birthDirection && <Arrow up={result.birthDirection === 'up'} /> },
      { key: 'status', match: result.status, text: statusText(actor) },
      { key: 'oscar', match: result.oscar, text: oscarText(actor) },
    ];
    const isFresh = fresh === actor.id;
    const win = actor.id === answer.id;
    const takeCode = String(take).padStart(2, '0');
    return (
      <div key={actor.id} role="row" className={`ad-row${isFresh ? ' is-fresh' : ''}${win ? ' is-star' : ''}`}>
        <div role="cell" className="ad-portrait">
          <Portrait actor={actor} language={language} />
          <span className="ad-portrait-name">{actor.name}</span>
        </div>
        <div className="ad-strip">
          <span className="ad-strip-edge" aria-hidden="true"><span>35MM · TAKE {takeCode}</span><span>GUESSIT SAFETY FILM {take + 3}A</span><span>35MM · TAKE {takeCode}</span><span>GUESSIT SAFETY FILM {take + 3}A</span></span>
          {tiles.map((tile, index) => (
            <div key={tile.key} role="cell" className={`ad-tile is-${tile.match}`} style={{ '--i': index } as CSSProperties}
              aria-label={`${columns[index + 1]}: ${tile.text}, ${label[tile.match]}${tile.key === 'birth' && result.birthDirection ? `, ${result.birthDirection === 'up' ? t('the star is younger', 'yıldız daha genç') : t('the star is older', 'yıldız daha yaşlı')}` : ''}`}>
              <span className="ad-tile-face">
                <span className="ad-tile-text">{tile.text}</span>
                {tile.extra ?? (tile.key !== 'birth' && <Mark match={tile.match} />)}
              </span>
            </div>
          ))}
          <span className="ad-strip-numbers" aria-hidden="true">{[1, 2, 3, 4, 5].map((frame) => <span key={frame}>{String(take * 10 + frame).padStart(3, '0')}</span>)}</span>
        </div>
      </div>
    );
  };

  const rules = (
    <ol>
      <li>{t('Every day there is one mystery film star. Type any actor and pick them from the list.', 'Her gün bir gizli film yıldızı var. Bir oyuncu yaz ve listeden seç.')}</li>
      <li>{t('Each guess turns over five clues: gender, nationality, birth year, alive or deceased, and Oscars.', 'Her tahmin beş ipucunu açar: cinsiyet, uyruk, doğum yılı, hayatta mı vefat mı, ve Oscar.')}</li>
      <li>{t('Green is a match. Amber is close: a shared citizenship or a country on the same continent, a birth year within 5 years, or Oscar winner vs. nominee. Red is wrong.', 'Yeşil: aynı. Turuncu: yakın — ortak bir vatandaşlık ya da aynı kıtadan bir ülke, en fazla 5 yıl farklı doğum yılı, ya da Oscar kazanan/aday. Kırmızı: farklı.')}</li>
      <li>{t('The arrow points to the star\'s birth year: ↑ later, ↓ earlier.', 'Ok, yıldızın doğum yılını gösterir: ↑ daha geç, ↓ daha erken.')}</li>
      <li>{t(`After ${FILM_CLUE_AFTER} tries a notable film unlocks, after ${INITIALS_CLUE_AFTER} the star's initials.`, `${FILM_CLUE_AFTER} tahminden sonra bilinen bir filmi, ${INITIALS_CLUE_AFTER} tahminden sonra baş harfleri açılır.`)}</li>
    </ol>
  );

  return (
    <div className={`actordle${revealing ? ' is-revealing' : ''}${showResult && won ? ' is-won' : ''}`} lang={language}>
      <GameHeader activeGame="actordle" language={language} onLanguageChange={setLanguage}
        help={<>{rules}<p>{t('Oscar means any Academy Award (including honorary awards) according to Wikidata. A new star arrives every day at 00:00 UTC.', 'Oscar, Wikidata’ya göre herhangi bir Akademi Ödülü demektir (onur ödülleri dahil). Her gün 00:00 UTC’de yeni bir yıldız gelir.')}</p></>} />

      <main className="ad-main">
        <section className="ad-intro">
          <GameBadge number={5} name={GAME_NAME} />
          <p className="ad-eyebrow">{t('Daily casting call', 'Günlük seçmeler')} · #{callNumber(now)}</p>
          <h1 className="ad-title" aria-label={t('Guess the star', 'Yıldızı bul')}><span aria-hidden="true">{t('Guess the ', 'Yıldızı ')}<em>{t('star', 'bul')}</em></span></h1>
          <p className="ad-sub">{t('Type any actor to compare clues and uncover today\'s mystery star.', 'Bir oyuncu yaz, ipuçlarını karşılaştır ve bugünün gizli yıldızını bul.')}</p>
          <p className="ad-call">
            <span>{t('Next call', 'Sonraki seçme')}</span>
            <time aria-label={t('Time until the next star', 'Sonraki yıldıza kalan süre')}>{formatCountdown(millisecondsToNextCall(now))}</time>
            <span>· {triesText(tries)}</span>
          </p>
        </section>

        {showResult
          ? (
            <section ref={resultRef} className={`ad-result ${won ? 'is-won' : 'is-lost'}`} aria-labelledby="ad-result-title">
              <div className="ad-result-photo"><Portrait actor={answer} language={language} /></div>
              <div className="ad-result-text">
                <p className="ad-result-kicker">{won ? t('That\'s a wrap!', 'Ve… kestik!') : t('Today\'s star was', 'Bugünün yıldızı')}</p>
                <h2 id="ad-result-title">{answer.name}</h2>
                <p className="ad-result-films">{answer.films.map((item) => `${language === 'tr' ? item.trTitle : item.title}${item.year ? ` (${item.year})` : ''}`).join(' · ')}</p>
                <p className="ad-result-line">
                  {won ? t(`Found in ${tries} ${tries === 1 ? 'try' : 'tries'}.`, `${tries} tahminde buldun.`) : t('Better luck tomorrow.', 'Yarın şansın daha iyi olsun.')}
                  {' '}<span>{t(`Streak: ${stats.streak} · Best: ${stats.best}`, `Seri: ${stats.streak} · Rekor: ${stats.best}`)}</span>
                </p>
                <p className="ad-result-next">{t('Next star in', 'Sonraki yıldız')} <b>{formatCountdown(millisecondsToNextCall(now))}</b></p>
              </div>
              {won && <span className="ad-result-stamp" aria-hidden="true">{t('CAST!', 'BULDUN!')}</span>}
            </section>
          )
          : <ActorSearch actors={data.actors} guessed={guessed} disabled={done || revealing} language={language} onGuess={guess} />}

        <div className="ad-clues">
          <button type="button" className={`ad-clue${filmUnlocked ? ' is-open' : ''}${revealed.film || done ? ' is-shown' : ''}`} disabled={!filmUnlocked}
            aria-expanded={filmUnlocked ? revealed.film || done : undefined}
            onClick={() => { if (!revealed.film) playStamp(); setRevealed((value) => ({ ...value, film: true })); }}>
            <ClueIcon open={filmUnlocked} />
            <b>{t('Notable film', 'Bilinen filmi')}</b>
            <span>· {revealed.film || done ? filmText : filmUnlocked ? t('Tap to reveal', 'Görmek için dokun') : t(`Unlocks in ${FILM_CLUE_AFTER - tries} ${FILM_CLUE_AFTER - tries === 1 ? 'try' : 'tries'}`, `${FILM_CLUE_AFTER - tries} tahmin sonra`)}</span>
          </button>
          <button type="button" className={`ad-clue${initialsUnlocked ? ' is-open' : ''}${revealed.initials || done ? ' is-shown' : ''}`} disabled={!initialsUnlocked}
            aria-expanded={initialsUnlocked ? revealed.initials || done : undefined}
            onClick={() => { if (!revealed.initials) playStamp(); setRevealed((value) => ({ ...value, initials: true })); }}>
            <ClueIcon open={initialsUnlocked} />
            <b>{t('Initials', 'Baş harfler')}</b>
            <span>· {revealed.initials || done ? initials(answer.name) : initialsUnlocked ? t('Tap to reveal', 'Görmek için dokun') : t(`Unlocks in ${INITIALS_CLUE_AFTER - tries} ${INITIALS_CLUE_AFTER - tries === 1 ? 'try' : 'tries'}`, `${INITIALS_CLUE_AFTER - tries} tahmin sonra`)}</span>
          </button>
        </div>

        {guesses.length > 0 && (
          <div className="ad-board-scroll">
            <div className="ad-board" role="table" aria-label={t('Your guesses, newest first', 'Tahminlerin, en yenisi üstte')}>
              <div className="ad-head" role="row">{columns.map((column) => <span key={column} role="columnheader">{column}</span>)}</div>
              {[...guesses].map((actor, index) => ({ actor, take: index + 1 })).reverse().map(({ actor, take }) => row(actor, take))}
            </div>
          </div>
        )}

        <aside className="ad-legend" aria-label={t('Color indicators', 'Renk göstergeleri')}>
          <h2>{t('Color indicators', 'Renk göstergeleri')}</h2>
          <ul>
            <li><i className="is-correct" />{t('Correct', 'Doğru')}</li>
            <li><i className="is-partial" />{t('Close', 'Yakın')}</li>
            <li><i className="is-incorrect" />{t('Incorrect', 'Yanlış')}</li>
            <li><Arrow up /><span>/</span><Arrow up={false} />{t('Later / Earlier', 'Daha geç / Daha erken')}</li>
          </ul>
        </aside>

        {!done && tries > 0 && (
          <button type="button" className={`ad-giveup${confirmGiveUp ? ' is-confirming' : ''}`} onClick={giveUp} onBlur={() => setConfirmGiveUp(false)} disabled={revealing}>
            {confirmGiveUp ? t('Sure? Reveal today\'s star', 'Emin misin? Yıldızı göster') : t('Give up?', 'Pes mi ediyorsun?')}
          </button>
        )}
        {import.meta.env.DEV && (
          <p className="ad-dev">
            <button type="button" onClick={resetToday}>{t('Reset today’s game (dev)', 'Bugünkü oyunu sıfırla (test)')}</button>
          </p>
        )}
      </main>

      <footer className="ad-footer">
        <span>guessit. — {t('for the love of cinema', 'sinema sevgisiyle')}</span>
        <span><a href="https://www.wikidata.org/">{t('Actor data: Wikidata · CC0', 'Oyuncu verisi: Wikidata · CC0')}</a> · <a href="https://commons.wikimedia.org/">{t('Portraits: Wikimedia Commons', 'Portreler: Wikimedia Commons')}</a></span>
      </footer>
    </div>
  );
}

function ClueIcon({ open }: { open: boolean }) {
  return <svg className="ad-clue-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d={open ? 'M8 11V8a4 4 0 0 1 7.5-2' : 'M8 11V8a4 4 0 0 1 8 0v3'} /></svg>;
}
