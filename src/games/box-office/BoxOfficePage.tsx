import { useEffect, useRef, useState } from 'react';
import { translator, useGameLanguage, type TicketLanguage } from '../../shared/ui/movie-ticket/language';
import { GameHeader } from '../../shared/ui/game-header/GameHeader';
import { GameBadge } from '../../shared/ui/game-header/GameBadge';
import { playMiss, playStamp } from '../../shared/ui/reel-change/sound';
import { playCountTicks } from './count-sound';
import { formatUsd, formatUsdShort, isRight, pickNext, type BoxOfficeFilm, type Guess } from './domain/game';
import './box-office.css';

interface Props {
  /** Playable films (see playablePool). */
  readonly films: readonly BoxOfficeFilm[];
  /** Fixed randomness for tests. */
  readonly random?: () => number;
}

export const GAME_NAME = 'Box Office';
const BEST_KEY = 'guessit:box-office:best';
/** How long the counter runs, how long the verdict stays, and the slide itself (ms). */
const COUNT_MS = 1100;
const HOLD_MS = 750;
const SLIDE_MS = 700;
/** Every this many right guesses in a row is a new level on the streak reel. */
const MILESTONE = 5;

type Phase = 'guess' | 'reveal' | 'slide' | 'over';

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function readBest(): number { try { return Math.max(0, Number(localStorage.getItem(BEST_KEY)) || 0); } catch { return 0; } }
function saveBest(value: number) { try { localStorage.setItem(BEST_KEY, String(value)); } catch { /* optional */ } }

function deal(films: readonly BoxOfficeFilm[], random: () => number) {
  const seen = new Set<string>();
  const take = (against: BoxOfficeFilm | null) => { const film = pickNext(films, against, seen, random); seen.add(film.id); return film; };
  const known = take(null);
  const challenger = take(known);
  const incoming = take(challenger);
  return { cards: [known, challenger, incoming] as const, seen };
}

function Poster({ film, language }: { film: BoxOfficeFilm; language: TicketLanguage }) {
  const [failed, setFailed] = useState(false);
  return <div className="bo-poster">
    {failed
      ? <span className="bo-poster-fallback" aria-hidden="true"><span>{film.title}</span></span>
      : <img src={film.poster} alt={language === 'tr' ? `${film.title} afişi` : `${film.title} poster`} draggable={false} onError={() => setFailed(true)} />}
  </div>;
}

export function BoxOfficePage({ films, random = Math.random }: Props) {
  const { language, setLanguage } = useGameLanguage();
  const t = translator(language);
  const [run, setRun] = useState(() => deal(films, random));
  const [phase, setPhase] = useState<Phase>('guess');
  const [guess, setGuess] = useState<Guess | null>(null);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(readBest);
  const [shown, setShown] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const againRef = useRef<HTMLButtonElement>(null);
  const higherRef = useRef<HTMLButtonElement>(null);
  /** After "Play again" the old buttons are gone: put the cursor on the new Higher button. */
  const refocus = useRef(false);
  const [known, challenger, incoming] = run.cards;
  const right = guess ? isRight(known, challenger, guess) : null;

  useEffect(() => { document.title = `${GAME_NAME} · GuessIt`; }, []);
  // Warm the next poster so it slides in already painted.
  useEffect(() => { const image = new Image(); image.src = incoming.poster; }, [incoming.poster]);

  // Reveal: count the challenger's gross up, stamp the verdict, then slide or stop.
  useEffect(() => {
    if (phase !== 'reveal' || right === null) return;
    const target = challenger.worldwideGrossUsd;
    const duration = reducedMotion() ? 0 : COUNT_MS;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = duration ? Math.min(1, (now - start) / duration) : 1;
      setShown(Math.round(target * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const stopTicks = playCountTicks(duration);
    const verdict = window.setTimeout(() => { if (right) playStamp(); else playMiss(); }, duration);
    const next = window.setTimeout(() => {
      if (right) {
        setStreak((value) => value + 1);
        setPhase('slide');
      } else {
        if (streak > best) { setBest(streak); saveBest(streak); setNewBest(true); }
        setPhase('over');
      }
    }, duration + HOLD_MS);
    return () => { cancelAnimationFrame(frame); stopTicks(); window.clearTimeout(verdict); window.clearTimeout(next); };
  }, [phase, right, challenger.worldwideGrossUsd, streak, best]);

  // Slide: the known film leaves on the left, the challenger takes its place, a new one comes in from the right.
  useEffect(() => {
    if (phase !== 'slide') return;
    const timer = window.setTimeout(() => {
      setRun(({ cards: [, nextKnown, nextChallenger], seen }) => {
        const film = pickNext(films, nextChallenger, seen, random);
        const nextSeen = new Set(seen).add(film.id);
        return { cards: [nextKnown, nextChallenger, film] as const, seen: nextSeen };
      });
      setGuess(null);
      setPhase('guess');
    }, reducedMotion() ? 0 : SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [phase, films, random]);

  useEffect(() => {
    if (phase !== 'over') return;
    againRef.current?.focus({ preventScroll: true });
    againRef.current?.closest('section')?.scrollIntoView?.({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
  }, [phase]);

  useEffect(() => {
    if (phase === 'guess' && refocus.current) { refocus.current = false; higherRef.current?.focus({ preventScroll: true }); }
  }, [phase, run]);

  function choose(next: Guess) {
    if (phase !== 'guess') return;
    setGuess(next);
    setShown(0);
    setPhase('reveal');
  }

  function playAgain() {
    setRun(deal(films, random));
    setGuess(null);
    setStreak(0);
    setNewBest(false);
    setPhase('guess');
    refocus.current = true;
    window.scrollTo?.({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  const level = Math.floor(streak / MILESTONE) + 1;
  const nextMilestone = level * MILESTONE;
  const year = (film: BoxOfficeFilm) => film.releaseYear ? ` (${film.releaseYear})` : '';
  const grossLabel = t('Worldwide box office gross', 'Dünya geneli gişe hasılatı');
  /** Films are numbered in the order this run dealt them: FILM 01, FILM 02… */
  const order = [...run.seen];
  const filmNumber = (film: BoxOfficeFilm) => String(order.indexOf(film.id) + 1).padStart(2, '0');
  const directedBy = (film: BoxOfficeFilm) => {
    const names = film.directors ?? [];
    if (!names.length) return null;
    const list = names.slice(0, 2).join(' & ') + (names.length > 2 ? ` +${names.length - 2}` : '');
    return t(`Directed by ${list}`, `Yönetmen: ${list}`);
  };

  const card = (film: BoxOfficeFilm, slot: 'known' | 'challenger' | 'incoming') => {
    const revealed = slot === 'known' || (slot === 'challenger' && phase !== 'guess');
    const counting = slot === 'challenger' && phase === 'reveal';
    const verdict = slot === 'challenger' && phase !== 'guess' && phase !== 'reveal' ? (right ? 'right' : 'wrong') : slot === 'challenger' && phase === 'reveal' && shown === film.worldwideGrossUsd ? (right ? 'right' : 'wrong') : null;
    return (
      <article key={film.id} className={`bo-card bo-card-${slot}${verdict ? ` is-${verdict}` : ''}`} aria-hidden={slot === 'incoming' ? true : undefined}
        aria-label={slot === 'incoming' ? undefined : `${film.title}${year(film)}`}>
        <div className="bo-frame">
          <i className="bo-corner bo-corner-tl" aria-hidden="true" /><i className="bo-corner bo-corner-tr" aria-hidden="true" />
          <span className="bo-edge bo-edge-top" aria-hidden="true">FILM {filmNumber(film)}{film.releaseYear ? ` · ${film.releaseYear}` : ''}{slot !== 'known' && <span className="bo-edge-ask"> · {t('Guess higher or lower', 'Yüksek mi düşük mü')}</span>}</span>
          <span className="bo-edge bo-edge-left" aria-hidden="true">FRAME 24 <b>▸</b> {filmNumber(film)}</span>
          <span className="bo-edge bo-edge-right" aria-hidden="true">GUESSIT 5219</span>
          <Poster film={film} language={language} />
        </div>
        <div className="bo-card-body">
          <div className="bo-heading"><h2 className="bo-film">{film.title}</h2><span className="bo-director">{directedBy(film) ?? (film.releaseYear ? String(film.releaseYear) : '')}</span></div>
          {revealed
            ? (
              <div className="bo-figure">
                <span className="bo-figure-value" aria-live={counting ? 'off' : undefined}>{formatUsd(counting ? shown : film.worldwideGrossUsd, language)}</span>
                <span className="bo-figure-label">{grossLabel}</span>
                <span className="bo-figure-short">{formatUsdShort(film.worldwideGrossUsd, language)}</span>
              </div>
            )
            : (
              <div className="bo-ask">
                <div className="bo-choices" role="group" aria-label={t(`Did ${film.title} gross more or less than ${known.title}?`, `${film.title}, ${known.title} filminden daha mı çok, daha mı az hasılat yaptı?`)}>
                  <button ref={slot === 'challenger' ? higherRef : undefined} type="button" className="bo-choice bo-higher" disabled={slot !== 'challenger' || phase !== 'guess'} tabIndex={slot === 'incoming' ? -1 : undefined} onClick={() => choose('higher')}>
                    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4 3.5 12h13z" /></svg>{t('Higher', 'Daha Yüksek')}
                  </button>
                  <button type="button" className="bo-choice bo-lower" disabled={slot !== 'challenger' || phase !== 'guess'} tabIndex={slot === 'incoming' ? -1 : undefined} onClick={() => choose('lower')}>
                    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16 3.5 8h13z" /></svg>{t('Lower', 'Daha Düşük')}
                  </button>
                </div>
                <span className="bo-than">{t(`Than ${known.title} (${formatUsd(known.worldwideGrossUsd, 'en')})`, `${known.title} filmine göre (${formatUsd(known.worldwideGrossUsd, 'tr')})`)}</span>
              </div>
            )}
        </div>
        {verdict && <span className={`bo-stamp bo-stamp-${verdict}`} aria-hidden="true">{verdict === 'right' ? t('RIGHT', 'DOĞRU') : t('WRONG', 'YANLIŞ')}</span>}
      </article>
    );
  };

  const vs = phase === 'guess' || (phase === 'reveal' && shown !== challenger.worldwideGrossUsd) ? 'vs' : right ? 'right' : 'wrong';

  const rules = (
    <ol>
      <li>{t('On the left you see a film and how much it grossed worldwide.', 'Solda bir film ve dünya genelinde ne kadar hasılat yaptığı yazar.')}</li>
      <li>{t('Guess whether the film on the right grossed more (Higher) or less (Lower).', 'Sağdaki filmin daha çok mu (Daha Yüksek) daha az mı (Daha Düşük) hasılat yaptığını tahmin et.')}</li>
      <li>{t('Right: the right film moves to the left and a new film comes in.', 'Doğruysa sağdaki film sola geçer, sağdan yeni bir film gelir.')}</li>
      <li>{t('Wrong: the run ends. How long a streak can you make?', 'Yanlışsa seri biter. Ne kadar uzun seri yapabilirsin?')}</li>
    </ol>
  );

  return (
    <div className={`box-office phase-${phase}`} lang={language}>
      <GameHeader activeGame="box-office" language={language} onLanguageChange={setLanguage}
        help={<>{rules}<p>{t('Figures are worldwide gross in US dollars as listed on Wikipedia (Wikidata when Wikipedia has none), not adjusted for inflation, so the two films are always released at most 10 years apart. Equal figures count as right either way.', 'Rakamlar Wikipedia’daki dünya geneli hasılattır (Wikipedia’da yoksa Wikidata), ABD doları, enflasyona göre düzeltilmemiş; bu yüzden karşılaştırılan iki film en fazla 10 yıl arayla çıkmıştır. Eşit rakamlarda iki tahmin de doğru sayılır.')}</p></>} />

      <main className="bo-main">
        <section className="bo-intro">
          <GameBadge number={4} name={GAME_NAME} />
          <p className="bo-eyebrow">{t('Higher or lower · worldwide gross', 'Yüksek mi düşük mü · dünya hasılatı')}</p>
          <h1 className="bo-title" aria-label={GAME_NAME}><span aria-hidden="true">Box <em>Office</em></span></h1>
          <p className="bo-sub">{t('Which film made more at the box office? Keep guessing right to build your streak.', 'Hangi film gişede daha çok kazandı? Doğru bildikçe serin uzar.')}</p>
        </section>

        <div className="bo-scores" aria-live="polite">
          <div className="bo-stub"><span className="bo-stub-label">{t('Streak', 'Seri')}</span><span key={streak} className="bo-stub-value">{streak}</span></div>
          <div className="bo-stub bo-stub-best"><span className="bo-stub-label">{t('Best', 'Rekor')}</span><span className="bo-stub-value">{best}</span></div>
        </div>

        <div className="bo-stage">
          <div className="bo-viewport">
            <div className="bo-track" onTransitionEnd={(event) => { if (event.target === event.currentTarget) event.stopPropagation(); }}>
              {card(known, 'known')}
              {card(challenger, 'challenger')}
              {card(incoming, 'incoming')}
            </div>
          </div>
          <span className={`bo-vs is-${vs}`} aria-hidden="true">
            {vs === 'vs' ? 'VS' : vs === 'right'
              ? <svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
              : <svg viewBox="0 0 24 24"><path d="m6.5 6.5 11 11m0-11-11 11" /></svg>}
          </span>
        </div>

        {phase !== 'over' && (
          <div className="bo-progress" aria-hidden="true">
            <div className="bo-reel"><span style={{ width: `${(streak % MILESTONE) / MILESTONE * 100}%` }} /></div>
            <p><b>{t(`${streak} in a row`, `Üst üste ${streak}`)}</b> · {t(`Next milestone: ${nextMilestone} wins (Level ${level + 1})`, `Sıradaki hedef: ${nextMilestone} galibiyet (Seviye ${level + 1})`)}</p>
          </div>
        )}

        <p className="bo-status" role="status">
          {phase === 'over'
            ? t(`${challenger.title} grossed ${formatUsdShort(challenger.worldwideGrossUsd, 'en')}, ${challenger.worldwideGrossUsd > known.worldwideGrossUsd ? 'more' : 'less'} than ${known.title}.`, `${challenger.title} ${formatUsdShort(challenger.worldwideGrossUsd, 'tr')} hasılat yaptı, ${known.title} filminden ${challenger.worldwideGrossUsd > known.worldwideGrossUsd ? 'daha çok' : 'daha az'}.`)
            : phase === 'slide' ? t('Right! Next film…', 'Doğru! Sıradaki film…') : ''}
        </p>

        {phase === 'over' && (
          <section className="bo-over" aria-labelledby="bo-over-title">
            <p className="bo-over-kicker">{t('The End', 'Son')}</p>
            <h2 id="bo-over-title">{newBest ? t(`New record: ${streak}!`, `Yeni rekor: ${streak}!`) : t(`Your streak: ${streak}`, `Serin: ${streak}`)}</h2>
            <p>{streak === 0 ? t('Shake it off and try again.', 'Olsun, bir daha dene.') : newBest ? t('Best run so far on this device.', 'Bu cihazdaki en iyi serin.') : t(`Your record is ${best}.`, `Rekorun ${best}.`)}</p>
            <button ref={againRef} type="button" className="bo-again" onClick={playAgain}>{t('Play again', 'Tekrar oyna')}</button>
          </section>
        )}
      </main>

      <footer className="bo-footer">
        <span>guessit. — {t('for the love of cinema', 'sinema sevgisiyle')}</span>
        <span>
          <a href={known.wikipedia}>{t('Figures and posters: Wikipedia', 'Rakamlar ve afişler: Wikipedia')}</a>
          {' · '}
          <a href="https://www.wikidata.org/wiki/Property:P2142">Wikidata</a>
        </span>
      </footer>
    </div>
  );
}
