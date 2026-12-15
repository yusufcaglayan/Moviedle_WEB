import { useEffect, useRef, useState } from 'react';
import type { MovieRepository } from '../../data/movies';
import { translator, useGameLanguage } from '../../shared/ui/movie-ticket/language';
import { GameHeader } from '../../shared/ui/game-header/GameHeader';
import BlurBattle from './blurBattle';
import { pickFilm, type BlurBattleFilm } from './domain/game';
import './blur-battle.css';

interface Props {
  readonly films: readonly BlurBattleFilm[];
  readonly repository: MovieRepository;
  readonly random?: () => number;
}

export const GAME_NAME = 'Blur Battle';

export function BlurBattlePage({ films, repository, random = Math.random }: Props) {
  const { language, setLanguage } = useGameLanguage();
  const t = translator(language);
  const [film, setFilm] = useState(() => pickFilm(films, random));
  const [round, setRound] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const autoScrollingRef = useRef(false);
  const lastScrollYRef = useRef(0);

  useEffect(() => { document.title = `${GAME_NAME} · GuessIt`; }, []);
  function posterFitWidth(stage: HTMLElement): number | null {
    const controls = stage.querySelector<HTMLElement>('.bb-controls');
    if (!controls) return null;
    const headerBottom = document.querySelector('.game-header')?.getBoundingClientRect().bottom ?? 0;
    const availableHeight = window.innerHeight - headerBottom - 24;
    return Math.min(520, Math.max(80, (availableHeight - controls.getBoundingClientRect().height - 26) * 2 / 3));
  }
  useEffect(() => {
    lastScrollYRef.current = window.scrollY;
    const onScroll = () => {
      const current = window.scrollY;
      if (!autoScrollingRef.current) {
        const stage = stageRef.current;
        const game = stage?.querySelector<HTMLElement>('.bb-game');
        const gameRect = game?.getBoundingClientRect();
        const headerBottom = document.querySelector('.game-header')?.getBoundingClientRect().bottom ?? 0;
        const visible = gameRect ? gameRect.bottom > headerBottom && gameRect.top < window.innerHeight : false;
        if (stage && visible && current < lastScrollYRef.current) {
          stage.style.removeProperty('--bb-poster-fit-width');
        } else if (stage && visible && current > lastScrollYRef.current) {
          const width = posterFitWidth(stage);
          if (width !== null) stage.style.setProperty('--bb-poster-fit-width', `${width}px`);
        }
      }
      lastScrollYRef.current = current;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function focusGame() {
    const stage = stageRef.current;
    const game = stage?.querySelector<HTMLElement>('.bb-game');
    const controls = game?.querySelector<HTMLElement>('.bb-controls');
    if (!stage || !game || !controls) return;

    const width = posterFitWidth(stage);
    if (width !== null) stage.style.setProperty('--bb-poster-fit-width', `${width}px`);

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const headerBottom = document.querySelector('.game-header')?.getBoundingClientRect().bottom ?? 0;
    const top = window.scrollY + game.getBoundingClientRect().top - headerBottom - 12;
    autoScrollingRef.current = true;
    window.requestAnimationFrame(() => {
      if (reducedMotion) {
        window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
        autoScrollingRef.current = false;
        return;
      }
      const start = window.scrollY;
      const distance = Math.max(0, top) - start;
      const duration = 650;
      const startTime = performance.now();
      const easeInOut = (value: number) => value < .5 ? 4 * value ** 3 : 1 - (-2 * value + 2) ** 3 / 2;
      const step = (now: number) => {
        const progress = Math.min(1, (now - startTime) / duration);
        window.scrollTo({ top: start + distance * easeInOut(progress), behavior: 'auto' });
        if (progress < 1) window.requestAnimationFrame(step);
        else autoScrollingRef.current = false;
      };
      window.requestAnimationFrame(step);
    });
  }

  function playAgain() {
    setFilm(pickFilm(films, random));
    setRound((value) => value + 1);
  }

  const rules = (
    <ol>
      <li>{t('A famous movie poster starts almost completely blurred.', 'Ünlü bir film afişi neredeyse tamamen bulanık başlar.')}</li>
      <li>{t('Search for a film and select it from the list. Every wrong guess clears the poster a little more.', 'Bir film ara ve listeden seç. Her yanlış tahmin afişi biraz daha netleştirir.')}</li>
      <li>{t('You have five guesses. Guess correctly before the poster is fully revealed.', 'Beş tahmin hakkın var. Poster tamamen açılmadan doğruyu bul.')}</li>
    </ol>
  );

  return (
    <div className="blur-battle" lang={language}>
      <GameHeader activeGame="blur-battle" language={language} onLanguageChange={setLanguage}
        help={<>{rules}<p>{t('Posters are Wikimedia images used by the Box Office game.', 'Afişler Box Office oyununda kullanılan Wikimedia görselleridir.')}</p></>} />

      <main className="bb-main">
        <section className="bb-intro">
          <p className="bb-eyebrow">{t('A poster guessing game', 'Bir afiş tahmin oyunu')}</p>
          <h1 className="bb-title" aria-label={GAME_NAME}><span aria-hidden="true">Blur <em>Battle</em></span></h1>
          <p className="bb-sub">{t('Can you name the movie before the poster comes into focus?', 'Poster netleşmeden filmi tanıyabilir misin?')}</p>
        </section>

        <div ref={stageRef} className="bb-stage">
          <div className="bb-stage-note">
            <span>{t('Poster', 'Afiş')}</span>
            <button type="button" className="bb-stage-callout" onClick={focusGame}>
              {t('Guess the movie', 'Filmi tahmin et')}
            </button>
          </div>
          <BlurBattle key={round} posterUrl={film.poster} answer={film.title} answerId={film.id} repository={repository} language={language} onPlayAgain={playAgain} />
        </div>
      </main>

      <footer className="bb-footer">
        <span>guessit. — {t('for the love of cinema', 'sinema sevgisiyle')}</span>
        <span>
          <a href={film.wikipedia}>{t('Poster: Wikipedia', 'Afiş: Wikipedia')}</a>
          {' · '}
          <a href="https://www.wikidata.org/">Wikidata</a>
        </span>
      </footer>
    </div>
  );
}
