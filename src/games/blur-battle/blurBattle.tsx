import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Movie, MovieRepository } from '../../data/movies';
import { MovieSearch } from '../moviedle/components/MovieSearch';
import { translator, type TicketLanguage } from '../../shared/ui/movie-ticket/language';
import { isCorrectGuess, pixelCount } from './domain/game';

export interface BlurBattleProps {
  readonly posterUrl: string;
  readonly answer: string;
  readonly answerId: string;
  /** Release year of the answer; lets wrong guesses say "too old" or "too recent". */
  readonly answerYear?: number | null;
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
  answerYear = null,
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
  const focus = isRevealed ? 100 : Math.round(renderedAttempts / Math.max(1, maxGuesses - 1) * 100);
  const yearNote = (movie: Movie) => {
    if (!answerYear || !movie.releaseYear || movie.id === answerId) return null;
    if (movie.releaseYear > answerYear) return t('Too recent', 'Çok yeni');
    if (movie.releaseYear < answerYear) return t('Too old', 'Çok eski');
    return t('Same year', 'Aynı yıl');
  };

  return (
    <section className="bb-game" aria-label={t('Blur Battle guessing game', 'Blur Battle tahmin oyunu')}>
      <div className="bb-meta">
        <span className="bb-attempt">
          {status === 'playing'
            ? t(`Attempt ${attemptCount + 1} of ${maxGuesses}`, `Tahmin ${attemptCount + 1} / ${maxGuesses}`)
            : status === 'won' ? t('Solved', 'Bulundu') : t('Revealed', 'Açıklandı')}
        </span>
        <span className="bb-resolution">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" /><circle cx="12" cy="12" r="3" /></svg>
          {isRevealed ? t('Full resolution', 'Tam çözünürlük') : t(`Pixel resolution: ${pixelResolution}`, `Piksel çözünürlüğü: ${pixelResolution}`)}
        </span>
      </div>

      <div className={`bb-canvas-shell${isRevealed ? ' is-revealed' : ''}`}>
        <i className="bb-corner bb-corner-tl" aria-hidden="true" />
        <i className="bb-corner bb-corner-tr" aria-hidden="true" />
        <i className="bb-corner bb-corner-bl" aria-hidden="true" />
        <i className="bb-corner bb-corner-br" aria-hidden="true" />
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
        <span className="bb-edge-code" aria-hidden="true">GUESSIT ▸ 5247 · {String(renderedAttempts + 1).padStart(2, '0')}A</span>
        <span className="bb-frame-caption" aria-hidden="true">
          {isRevealed ? t('Fully in focus', 'Tamamen net') : t('Blurred reveal in progress', 'Bulanık gösterim sürüyor')}
        </span>
      </div>

      <div className="bb-focus" aria-hidden="true">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" /><path d="m12 3.5 3 7.2M20.1 9.4l-7.6 1.4M17.6 18.4l-5-5.8M8.4 19.7l2.4-7.3M3.6 13.3l6.9-3.1M7 5.2l4.3 6" /></svg>
        <span className="bb-focus-track"><span style={{ width: `${focus}%` }} /></span>
        <svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /></svg>
      </div>

      <div className="bb-controls">
        <p className={`bb-status${status === 'playing' ? ' bb-sr-only' : ''}`} role="status">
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

        {(guesses.length > 0 || status === 'playing') && (
          <ol className="bb-log" aria-label={t('Guesses', 'Tahminler')}>
            {guesses.map((movie, index) => {
              const correct = movie.id === answerId;
              const note = yearNote(movie);
              return (
                <li key={movie.id} className={correct ? 'is-correct' : 'is-wrong'}>
                  <span className="bb-log-n">{index + 1} ·</span>
                  <span className="bb-log-title">{movie.title}{movie.releaseYear ? ` (${movie.releaseYear})` : ''}</span>
                  <span className="bb-log-verdict">
                    — <b>{correct ? `✓ ${t('Correct', 'Doğru')}` : `✕ ${t('Incorrect', 'Yanlış')}`}</b>{note && <span> ({note})</span>}
                  </span>
                </li>
              );
            })}
            {status === 'playing' && (
              <li className="is-current">
                <span className="bb-log-n">{attemptCount + 1} ·</span>
                <span className="bb-log-title">{selected ? selected.title : t('Your next guess…', 'Sıradaki tahminin…')}</span>
              </li>
            )}
          </ol>
        )}

        {status === 'playing' && (
          <p className="bb-help">
            {attemptCount + 2 <= maxGuesses && <>{t(`Next focus increase at Attempt ${attemptCount + 2}. `, `Bir sonraki netleşme ${attemptCount + 2}. tahminde. `)}</>}
            {t('Keyboard: ↑ ↓ to select, Enter to guess.', 'Klavye: seçmek için ↑ ↓, tahmin için Enter.')}
          </p>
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
