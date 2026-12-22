import { useEffect, useRef, useState } from 'react';
import type { MovieRepository } from '../../data/movies';
import { translator, useGameLanguage } from '../../shared/ui/movie-ticket/language';
import { GameHeader } from '../../shared/ui/game-header/GameHeader';
import { GameBadge } from '../../shared/ui/game-header/GameBadge';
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
  /** Poster width that lets the whole game (attempt chips to help line) fit under the header. */
  function posterFitWidth(stage: HTMLElement): number | null {
    const game = stage.querySelector<HTMLElement>('.bb-game');
    const shell = stage.querySelector<HTMLElement>('.bb-canvas-shell');
    const mat = stage.querySelector<HTMLElement>('.bb-poster-mat');
    if (!game || !shell || !mat) return null;
    const headerBottom = document.querySelector('.game-header')?.getBoundingClientRect().bottom ?? 0;
    const availableHeight = window.innerHeight - headerBottom - 24;
    const around = game.offsetHeight - mat.offsetHeight;
    const sideChrome = shell.offsetWidth - mat.offsetWidth;
    return Math.min(360, Math.max(180, (availableHeight - around) * 2 / 3 + sideChrome));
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
        // Grow back only at the very top: shrinking the poster shortens the page, and the
        // browser's resulting scroll shift would otherwise read as "scrolling up" and
        // grow it again, making the poster pulse in a loop.
        if (stage && current <= 4) {
          stage.style.removeProperty('--bb-poster-fit-width');
        } else if (stage && visible && current - lastScrollYRef.current > 2 && !stage.style.getPropertyValue('--bb-poster-fit-width')) {
          const width = posterFitWidth(stage);
          if (width !== null) stage.style.setProperty('--bb-poster-fit-width', `${width}px`);
        }
      }
      lastScrollYRef.current = current;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
          <GameBadge number={3} name={GAME_NAME} />
          <p className="bb-eyebrow">{t('A poster guessing game', 'Bir afiş tahmin oyunu')}</p>
          <h1 className="bb-title" aria-label={GAME_NAME}><span aria-hidden="true">Blur <em>Battle</em></span></h1>
          <p className="bb-sub">{t('Can you name the movie before the poster comes into focus?', 'Poster netleşmeden filmi tanıyabilir misin?')}</p>
        </section>

        <div ref={stageRef} className="bb-stage">
          <BlurBattle key={round} posterUrl={film.poster} answer={film.title} answerId={film.id} answerYear={film.releaseYear ?? null} repository={repository} language={language} onPlayAgain={playAgain} />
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
