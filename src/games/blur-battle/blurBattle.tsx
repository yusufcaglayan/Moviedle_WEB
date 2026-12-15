import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Movie, MovieRepository } from '../../data/movies';
import { MovieSearch } from '../moviedle/components/MovieSearch';
import { translator, type TicketLanguage } from '../../shared/ui/movie-ticket/language';
import { isCorrectGuess, pixelCount } from './domain/game';

export interface BlurBattleProps {
  readonly posterUrl: string;
  readonly answer: string;
  readonly answerId: string;
  readonly repository: MovieRepository;
  readonly maxGuesses?: number;
  readonly language?: TicketLanguage;
  readonly onWin?: (guessCount: number) => void;
  readonly onLose?: () => void;
  readonly onPlayAgain?: () => void;
}

const CANVAS_WIDTH = 360;
const CANVAS_HEIGHT = 540;

export default function BlurBattle({
  posterUrl,
  answer,
  answerId,
  repository,
  maxGuesses = 5,
  language = 'tr',
  onWin,
  onLose,
  onPlayAgain,
}: BlurBattleProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selected, setSelected] = useState<Movie | null>(null);
  const [guesses, setGuesses] = useState<readonly Movie[]>([]);
  const [status, setStatus] = useState<"playing" | "won" | "lost">("playing");
  const [imageState, setImageState] = useState<"loading" | "ready" | "error">("loading");

  const attemptCount = guesses.length;
  const isRevealed = status !== "playing";
  const renderedAttempts = isRevealed ? maxGuesses - 1 : attemptCount;
  const t = translator(language);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setImageState("loading");
    const context = canvas.getContext("2d");
    if (!context) {
      setImageState("error");
      return;
    }

    let cancelled = false;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (cancelled) return;
      const lowWidth = pixelCount(renderedAttempts);
      const lowHeight = Math.round(lowWidth * (CANVAS_HEIGHT / CANVAS_WIDTH));

      const sourceRatio = image.width / image.height;
      const targetRatio = CANVAS_WIDTH / CANVAS_HEIGHT;
      let sourceX = 0;
      let sourceY = 0;
      let sourceWidth = image.width;
      let sourceHeight = image.height;

      if (sourceRatio > targetRatio) {
        sourceWidth = image.height * targetRatio;
        sourceX = (image.width - sourceWidth) / 2;
      } else {
        sourceHeight = image.width / targetRatio;
        sourceY = (image.height - sourceHeight) / 2;
      }

      context.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      if (isRevealed) {
        context.imageSmoothingEnabled = true;
        context.filter = 'none';
        context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      } else {
        const pixelCanvas = document.createElement('canvas');
        pixelCanvas.width = lowWidth;
        pixelCanvas.height = lowHeight;
        const pixelContext = pixelCanvas.getContext('2d');
        if (!pixelContext) {
          setImageState('error');
          return;
        }
        pixelContext.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, lowWidth, lowHeight);
        context.imageSmoothingEnabled = false;
        context.filter = `blur(${Math.max(0, 14 - renderedAttempts * 3)}px)`;
        context.drawImage(pixelCanvas, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        context.filter = 'none';
      }
      setImageState("ready");
    };

    image.onerror = () => {
      if (!cancelled) setImageState('error');
    };
    image.src = posterUrl;
    return () => { cancelled = true; };
  }, [posterUrl, renderedAttempts, isRevealed]);

  function submitGuess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || status !== "playing") return;

    const nextGuesses = [...guesses, selected];
    setGuesses(nextGuesses);
    setSelected(null);

    const isCorrect = isCorrectGuess(selected.id, answerId);

    if (isCorrect) {
      setStatus("won");
      onWin?.(nextGuesses.length);
    } else if (nextGuesses.length >= maxGuesses) {
      setStatus("lost");
      onLose?.();
    }
  }

  const blurAmount = Math.max(0, 14 - renderedAttempts * 3);
  const pixelResolution = pixelCount(renderedAttempts);

  return (
    <section className="bb-game" aria-label={t('Blur Battle guessing game', 'Blur Battle tahmin oyunu')}>
      <div className="bb-canvas-shell">
        <span className="bb-frame-plaque" aria-hidden="true">{t('NOW SHOWING', 'ŞİMDİ GÖSTERİMDE')}</span>
        <div className="bb-poster-mat">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            aria-label={isRevealed
              ? t(`Poster for ${answer}`, `${answer} afişi`)
              : t(`Blurred poster, blur level ${blurAmount}`, `Bulanık poster, bulanıklık seviyesi ${blurAmount}`)}
          />

          {imageState !== "ready" && (
            <div className="bb-image-state" role="status">
              {imageState === "loading" ? t('Loading poster…', 'Poster yükleniyor…') : t('Poster unavailable', 'Poster yüklenemedi')}
            </div>
          )}

          {isRevealed && (
            <div className="bb-answer">
              {status === "won" ? t('Correct!', 'Doğru tahmin!') : t('The answer', 'Cevap')}: <strong>{answer}</strong>
            </div>
          )}
        </div>
      </div>

      <div className="bb-controls">
        <p className="bb-status" role="status">
          {status === "playing"
            ? t(`Guess ${attemptCount + 1}/${maxGuesses} · pixel resolution ${pixelResolution}`, `Tahmin ${attemptCount + 1}/${maxGuesses} · piksel çözünürlüğü ${pixelResolution}`)
            : status === "won"
              ? t(`You got it in ${attemptCount} ${attemptCount === 1 ? 'guess' : 'guesses'}.`, `${attemptCount} tahminle bildin.`)
              : t('No guesses left.', 'Tahmin hakkın bitti.')}
        </p>

        {status === "playing" && (
          <form className="bb-form" onSubmit={submitGuess}>
            <MovieSearch
              key={attemptCount}
              repository={repository}
              language={language}
              guessedIds={guesses.map((movie) => movie.id)}
              disabled={false}
              onSelect={setSelected}
            />
            <button type="submit" disabled={!selected}>
              {t('Guess', 'Tahmin et')}
            </button>
          </form>
        )}

        {guesses.length > 0 && (
          <div className="bb-guesses">
            <span>{t('Guesses', 'Tahminler')}</span>
            {guesses.map((movie) => <span key={movie.id} className="bb-guess">{movie.title}</span>)}
          </div>
        )}

        {status !== 'playing' && onPlayAgain && (
          <button type="button" className="bb-again" onClick={onPlayAgain}>
            {t('Play again', 'Tekrar oyna')}
          </button>
        )}
      </div>
    </section>
  );
}
