import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { Movie, MovieRepository } from '../../data/movies';
import { translator, useGameLanguage } from '../../shared/ui/movie-ticket/language';
import { GridMovieSearch } from './components/GridMovieSearch';
import { Logo } from './components/Logo';
import { Mark } from './components/Marks';
import { generateBoard, type GridBoard } from './domain/board';
import type { Category, CategoryKind } from './domain/categories';
import { matchResult, newMatch, otherPlayer, passTurn, submitAnswer, type MatchState, type MoveRecord, type Player } from './domain/match';
import './cinema-grid.css';

interface Props {
  readonly repository: MovieRepository;
  readonly movies: readonly Movie[];
  readonly categories: readonly Category[];
  /** Fixed seed for tests; a new random board otherwise. */
  readonly seed?: number | undefined;
}

export const GAME_NAME = 'FilmTacToe';
const randomSeed = () => Math.floor(Math.random() * 2 ** 31);

const KIND_TAG: Record<CategoryKind, { en: string; tr: string }> = {
  decade: { en: 'Era', tr: 'Dönem' },
  genre: { en: 'Genre', tr: 'Tür' },
  director: { en: 'Director', tr: 'Yönetmen' },
  actor: { en: 'Lead actor', tr: 'Başrol' },
  country: { en: 'Country', tr: 'Ülke' },
  runtime: { en: 'Runtime', tr: 'Süre' },
  title: { en: 'Title', tr: 'Film adı' },
};

export function CinemaGridPage({ movies, categories, seed }: Props) {
  const { language, setLanguage } = useGameLanguage();
  const t = translator(language);
  const [boardSeed, setBoardSeed] = useState(() => seed ?? randomSeed());
  const board = useMemo<GridBoard>(() => generateBoard(movies, categories, boardSeed), [movies, categories, boardSeed]);
  const byId = useMemo(() => new Map(movies.map((movie) => [movie.id, movie])), [movies]);
  const [match, setMatch] = useState<MatchState>(() => newMatch());
  const [selectedCell, setSelectedCell] = useState<number | null>(null);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const answerRef = useRef<HTMLElement>(null);
  const result = matchResult(match);
  const playing = result.status === 'playing';

  useEffect(() => { document.title = `${GAME_NAME} · GuessIt`; }, []);

  const label = (category: Category) => category.label[language];
  /** Header text without the kind prefix, since the tag above already says it. */
  const value = (category: Category) => {
    if (category.kind === 'director' || category.kind === 'actor') return category.id.slice(category.id.indexOf(':') + 1);
    return label(category);
  };
  const tag = (category: Category) => KIND_TAG[category.kind][language];
  /** The two seats are Mr. Pink and Mr. Orange from Reservoir Dogs: pink X, orange O. */
  const playerName = (player: Player) => player === 'X' ? t('Mr. Pink', 'Bay Pembe') : t('Mr. Orange', 'Bay Turuncu');
  const rowOf = (cell: number) => board.rows[Math.floor(cell / 3)]!;
  const columnOf = (cell: number) => board.columns[cell % 3]!;
  const cellName = (cell: number) => `${value(rowOf(cell))} × ${value(columnOf(cell))}`;
  const score = (player: Player) => match.cells.filter((cell) => cell?.owner === player).length;

  function startNewMatch() {
    setBoardSeed(randomSeed());
    setMatch(newMatch());
    setSelectedCell(null);
    setSelectedMovie(null);
    setResetKey((key) => key + 1);
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  }

  function pickCell(cell: number) {
    if (!playing || match.cells[cell]) return;
    setSelectedCell(cell);
    requestAnimationFrame(() => answerRef.current?.querySelector('input')?.focus({ preventScroll: true }));
    if (window.matchMedia?.('(max-width: 760px)').matches) answerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (selectedCell === null || !selectedMovie) return;
    const outcome = submitAnswer(match, board, selectedCell, selectedMovie);
    if (!outcome.ok) return;
    setMatch(outcome.state);
    setSelectedMovie(null);
    setResetKey((key) => key + 1);
    // Right or wrong, the turn changes hands: the next player picks a square of their own.
    setSelectedCell(null);
  }

  function handlePass() {
    setMatch(passTurn(match));
    setSelectedCell(null);
    setSelectedMovie(null);
    setResetKey((key) => key + 1);
  }

  const lastMove = match.history.at(-1);
  const movieTitle = (id: string) => byId.get(id)?.title ?? id;
  const describe = (move: MoveRecord) => {
    if (move.kind === 'pass') return t(`${playerName(move.player)} passed. ${playerName(otherPlayer(move.player))} to play.`, `${playerName(move.player)} pas geçti. Sıra: ${playerName(otherPlayer(move.player))}.`);
    const title = movieTitle(move.movieId);
    if (move.kind === 'claim') {
      return playing
        ? t(`${playerName(move.player)} took the square with ${title}. ${playerName(otherPlayer(move.player))} to play.`, `${playerName(move.player)}, ${title} ile kareyi aldı. Sıra: ${playerName(otherPlayer(move.player))}.`)
        : t(`${playerName(move.player)} took the square with ${title}.`, `${playerName(move.player)}, ${title} ile kareyi aldı.`);
    }
    const failed = move.failed.map((side) => `“${value(side === 'row' ? rowOf(move.cell) : columnOf(move.cell))}”`).join(t(' and ', ' ve '));
    return t(`${title} doesn’t fit ${failed}. ${playerName(otherPlayer(move.player))} to play.`, `${title}, ${failed} şartına uymuyor. Sıra: ${playerName(otherPlayer(move.player))}.`);
  };

  const rules = (
    <ol className="cg-steps">
      <li>{t('Pick an empty square.', 'Boş bir kare seç.')}</li>
      <li>{t('Name a film that fits both its row and its column.', 'Hem satırına hem sütununa uyan bir film yaz.')}</li>
      <li>{t('Right: the square is yours. Wrong: the turn passes.', 'Doğruysa kare senin, yanlışsa sıra rakibe geçer.')}</li>
      <li>{t('Three in a row — across, down or diagonal — wins.', 'Üç kareyi yan yana, alt alta ya da çapraz dizen kazanır.')}</li>
      <li>{t('Each film can be used only once per match.', 'Her film maçta yalnızca bir kez kullanılabilir.')}</li>
    </ol>
  );

  return (
    <div className={`cinema-grid turn-${match.turn.toLowerCase()}`} lang={language}>
      <header className="cg-header">
        <div className="cg-header-inner">
          <a className="cg-brand" href="/">guess<b>it</b>.</a>
          <nav aria-label={t('Games', 'Oyunlar')} className="cg-nav">
            <a href="/moviedle">Moviedle</a>
            <a href="/filmtactoe" aria-current="page">{GAME_NAME}</a>
          </nav>
          <div className="cg-tools">
            <button type="button" className="cg-pill-btn" onClick={() => setLanguage(language === 'tr' ? 'en' : 'tr')}
              aria-label={t('Switch to Turkish', 'İngilizceye geç')}>{language === 'tr' ? 'TR' : 'EN'}</button>
            <button type="button" className="cg-round-btn" onClick={() => setHelpOpen(true)} aria-label={t('How to play', 'Nasıl oynanır?')}>?</button>
          </div>
        </div>
      </header>

      <main className="cg-main">
        <section className="cg-intro">
          <p className="cg-eyebrow">{t('Mr. Pink vs. Mr. Orange · one screen', 'Bay Pembe vs. Bay Turuncu · tek ekran')}</p>
          <div className="cg-title-row">
            <Logo />
          </div>
          <p className="cg-sub">{t('Name a film that fits the row and the column to claim the square. Three in a row wins.', 'Satıra ve sütuna uyan bir film yaz, kareyi kap. Üçünü yan yana dizen kazanır.')}</p>
        </section>

        <div className="cg-layout">
        <section className="cg-players" aria-label={t('Players', 'Oyuncular')}>
            {(['X', 'O'] as const).map((player) => {
              const active = playing && match.turn === player;
              const won = result.status === 'won' && result.winner === player;
              return (
                <div key={player} className={`cg-player cg-player-${player.toLowerCase()}${active ? ' is-active' : ''}${won ? ' is-winner' : ''}`} aria-current={active ? 'true' : undefined}>
                  <span className="cg-player-lights" aria-hidden="true" />
                  <span className="cg-player-badge" aria-hidden="true"><Mark player={player} /></span>
                  <span className="cg-player-info">
                    <span className="cg-player-name">{playerName(player)}</span>
                    <span className="cg-player-state">
                      {won ? t('WINNER!', 'KAZANDI!') : active ? t('YOUR TURN', 'SIRA SENDE') : result.status === 'playing' ? t('Waiting…', 'Bekliyor…') : ' '}
                    </span>
                  </span>
                  <span className="cg-player-score" aria-label={t(`${score(player)} squares`, `${score(player)} kare`)}>{score(player)}</span>
                </div>
              );
            })}
          </section>
            <section className="cg-board" role="grid" aria-label={t('Board', 'Tahta')} aria-rowcount={4} aria-colcount={4}>
              <div className="cg-corner" aria-hidden="true" />
              {board.columns.map((column, index) => (
                <div key={column.id} className="cg-cat cg-cat-col" style={{ gridColumn: index + 2, gridRow: 1 }} role="columnheader" aria-label={label(column)}>
                  <span className={`cg-tag cg-tag-${column.kind}`}>{tag(column)}</span>
                  <span className="cg-cat-value">{value(column)}</span>
                </div>
              ))}
              {board.rows.map((row, index) => (
                <div key={row.id} className="cg-cat cg-cat-row" style={{ gridColumn: 1, gridRow: index + 2 }} role="rowheader" aria-label={label(row)}>
                  <span className={`cg-tag cg-tag-${row.kind}`}>{tag(row)}</span>
                  <span className="cg-cat-value">{value(row)}</span>
                </div>
              ))}
              <div className="cg-cells">
                {match.cells.map((cell, index) => {
                  const winning = result.status === 'won' && result.line.includes(index);
                  const selected = selectedCell === index;
                  const missed = lastMove?.kind === 'miss' && lastMove.cell === index;
                  return (
                    <button key={missed ? `miss-${match.history.length}` : index} type="button" role="gridcell"
                      className={`cg-cell${cell ? ` is-${cell.owner.toLowerCase()}` : ''}${selected ? ' is-selected' : ''}${winning ? ' is-winning' : ''}${missed ? ' is-missed' : ''}`}
                      aria-pressed={selected}
                      aria-label={`${cellName(index)}: ${cell ? `${playerName(cell.owner)}, ${movieTitle(cell.movieId)}` : t('empty', 'boş')}`}
                      disabled={!playing || !!cell} onClick={() => pickCell(index)}>
                      {cell
                        ? (<><span className="cg-cell-mark" aria-hidden="true"><Mark player={cell.owner} /></span><span className="cg-cell-title">{movieTitle(cell.movieId)}</span></>)
                        : (<><span className="cg-ghost" aria-hidden="true"><Mark player={match.turn} /></span><span className="cg-cell-empty" aria-hidden="true">{selected ? '?' : '+'}</span></>)}
                    </button>
                  );
                })}
              </div>
            </section>

            <section ref={answerRef} className="cg-answer" aria-live="polite">
              {result.status === 'won' && (
                <div className="cg-result cg-result-win">
                  <span className="cg-result-mark" aria-hidden="true"><Mark player={result.winner} /></span>
                  <p>{t(`${playerName(result.winner)} wins!`, `${playerName(result.winner)} kazandı!`)}</p>
                </div>
              )}
              {result.status === 'draw' && <div className="cg-result"><p>{t('All squares taken — it’s a draw.', 'Tüm kareler doldu — berabere.')}</p></div>}
              {playing && (
                <form onSubmit={handleSubmit} className="cg-form">
                  <GridMovieSearch movies={movies} excludedIds={match.usedMovieIds} disabled={selectedCell === null} resetKey={resetKey}
                    label={selectedCell === null
                      ? t(`${playerName(match.turn)}: pick an empty square first`, `${playerName(match.turn)}: önce boş bir kare seç`)
                      : t(`${playerName(match.turn)}, name a film for ${cellName(selectedCell)}`, `${playerName(match.turn)}, ${cellName(selectedCell)} için film yaz`)}
                    t={t} onSelect={setSelectedMovie}>
                    <button type="submit" className="cg-submit" disabled={selectedCell === null || !selectedMovie}>{t('Answer', 'Cevapla')}</button>
                  </GridMovieSearch>
                  <div className="cg-actions">
                    <button type="button" className="cg-text-btn" onClick={handlePass}>{t('Pass the turn', 'Pas geç')}</button>
                    <button type="button" className="cg-text-btn" onClick={startNewMatch}>{t('New board', 'Yeni tahta')}</button>
                  </div>
                </form>
              )}
              {lastMove && <p className={`cg-toast cg-toast-${lastMove.kind}`} role="status">{describe(lastMove)}</p>}
              {!playing && <button type="button" className="cg-primary" onClick={startNewMatch}>{t('Play again with a new board', 'Yeni tahtayla tekrar oyna')}</button>}
            </section>

            {!playing && (
              <section className="cg-reveal" aria-labelledby="cg-reveal-title">
                <h2 id="cg-reveal-title">{t('Films that would have fit', 'Bu karelere uyan filmler')}</h2>
                <ol>
                  {board.solutions.map((ids, index) => (
                    <li key={index}><strong>{cellName(index)}</strong> {ids.map((id) => byId.get(id)!).sort((a, b) => (b.popularity?.wikimediaSitelinks ?? 0) - (a.popularity?.wikimediaSitelinks ?? 0)).slice(0, 3).map((movie) => movie.title).join(' · ')}</li>
                  ))}
                </ol>
              </section>
            )}

          <aside className="cg-side">
            <section className="cg-card">
              <h2>{t('Moves', 'Hamleler')}</h2>
              {match.history.length === 0
                ? <p className="cg-muted">{t(`No moves yet. ${playerName('X')} starts.`, `Henüz hamle yok. ${playerName('X')} başlar.`)}</p>
                : (
                  <ol className="cg-log">
                    {match.history.map((move, index) => (
                      <li key={index} className={`cg-log-${move.kind}`}>
                        <span className={`cg-log-dot cg-log-dot-${move.player.toLowerCase()}`} aria-label={playerName(move.player)}>{move.player}</span>
                        <span className="cg-log-text">{move.kind === 'pass' ? t('Passed', 'Pas geçti') : movieTitle(move.movieId)}</span>
                        <span className="cg-log-state">{move.kind === 'claim' ? '✓' : move.kind === 'miss' ? '✗' : '—'}</span>
                      </li>
                    ))}
                  </ol>
                )}
            </section>
            <section className="cg-card">
              <h2>{t('How to play', 'Nasıl oynanır?')}</h2>
              {rules}
            </section>
          </aside>
        </div>
      </main>

      <footer className="cg-footer">
        <span>GuessIt — {t('for the love of cinema', 'sinema sevgisiyle')}</span>
        <a href="https://www.wikidata.org/wiki/Wikidata:Licensing">{t('Film data: Wikidata · CC0', 'Film verileri: Wikidata · CC0')}</a>
      </footer>

      {helpOpen && (
        <div className="cg-modal" role="dialog" aria-modal="true" aria-labelledby="cg-help-title" onClick={() => setHelpOpen(false)}
          onKeyDown={(event) => { if (event.key === 'Escape') setHelpOpen(false); }}>
          <div className="cg-modal-card" onClick={(event) => event.stopPropagation()}>
            <h2 id="cg-help-title">{t('How to play', 'Nasıl oynanır?')}</h2>
            {rules}
            <p className="cg-muted">{t('“Lead actor” means the first-billed actor in our catalog.', '“Başrol”, kataloğumuzda ilk sırada yazan oyuncudur.')}</p>
            <button type="button" className="cg-primary" autoFocus onClick={() => setHelpOpen(false)}>{t('Got it', 'Anladım')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
