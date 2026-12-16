import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { Movie, MovieRepository } from '../../data/movies';
import { translator, useGameLanguage } from '../../shared/ui/movie-ticket/language';
import { GameHeader } from '../../shared/ui/game-header/GameHeader';
import { GameBadge } from '../../shared/ui/game-header/GameBadge';
import { playMiss, playStamp } from '../../shared/ui/reel-change/sound';
import { GridMovieSearch } from './components/GridMovieSearch';
import { InkFilter, Mark } from './components/Marks';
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
const pad = (n: number) => String(n).padStart(2, '0');

const KIND_TAG: Record<CategoryKind, { en: string; tr: string }> = {
  decade: { en: 'Era', tr: 'Dönem' },
  genre: { en: 'Genre', tr: 'Tür' },
  director: { en: 'Director', tr: 'Yönetmen' },
  actor: { en: 'Lead actor', tr: 'Başrol' },
  language: { en: 'Language', tr: 'Dil' },
  runtime: { en: 'Runtime', tr: 'Süre' },
  title: { en: 'Title', tr: 'Film adı' },
  rating: { en: 'Rating', tr: 'Puan' },
};

export function CinemaGridPage({ repository, movies, categories, seed }: Props) {
  const { language, setLanguage } = useGameLanguage();
  const t = translator(language);
  const [boardSeed, setBoardSeed] = useState(() => seed ?? randomSeed());
  const board = useMemo<GridBoard>(() => generateBoard(movies, categories, boardSeed), [movies, categories, boardSeed]);
  const byId = useMemo(() => new Map(movies.map((movie) => [movie.id, movie])), [movies]);
  const [match, setMatch] = useState<MatchState>(() => newMatch());
  const [selectedCell, setSelectedCell] = useState<number | null>(null);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [showAnswers, setShowAnswers] = useState(false);
  const answerRef = useRef<HTMLElement>(null);
  const resolverRef = useRef<(() => Movie | null) | null>(null);
  const result = matchResult(match);
  const playing = result.status === 'playing';

  useEffect(() => { document.title = `${GAME_NAME} · GuessIt`; }, []);
  // Once a square is picked, the answer box is enabled: put the cursor there.
  useEffect(() => {
    if (selectedCell !== null) answerRef.current?.querySelector('input')?.focus({ preventScroll: true });
  }, [selectedCell]);

  // Phones: with a square picked, the answer box docks at the top of the screen and the
  // board sits right under it, so both stay visible above the on-screen keyboard.
  const [compact, setCompact] = useState(() => typeof window !== 'undefined' && (window.matchMedia?.('(max-width: 860px)').matches ?? false));
  useEffect(() => {
    const query = window.matchMedia?.('(max-width: 860px)');
    if (!query) return;
    const change = () => setCompact(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  const docked = compact && playing && selectedCell !== null;
  const slotRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const slot = slotRef.current;
    if (!slot) return;
    if (!docked) {
      slot.style.minHeight = '';
      // Wider screens: bring the answer box into view under the board, so picking a
      // square is enough to start typing; the board stays above it.
      if (selectedCell === null || !playing) return;
      const field = slot.querySelector('.cg-search')?.getBoundingClientRect();
      const headerBottom = Math.max(0, document.querySelector('.game-header')?.getBoundingClientRect().bottom ?? 0);
      if (!field) return;
      const below = field.bottom + 24 - window.innerHeight;
      const above = field.top - headerBottom - 16;
      if (below > 0) window.scrollBy({ top: Math.min(below + 80, above), behavior: 'smooth' });
      else if (above < 0) window.scrollBy({ top: above, behavior: 'smooth' });
      return;
    }
    const form = slot.firstElementChild as HTMLElement | null;
    slot.style.minHeight = `${slot.dataset.height ?? 0}px`;
    const place = () => {
      const header = document.querySelector('.game-header');
      slot.style.setProperty('--cg-dock-top', `${Math.max(0, header?.getBoundingClientRect().bottom ?? 0) + 8}px`);
    };
    place();
    const header = document.querySelector('.game-header');
    const sticky = header && getComputedStyle(header).position === 'sticky';
    const dockBottom = (sticky ? header.getBoundingClientRect().bottom : 0) + 8 + (form?.offsetHeight ?? 0) + 8;
    const board = boardRef.current?.getBoundingClientRect();
    if (board && Math.abs(board.top - dockBottom) > 12) window.scrollBy({ top: board.top - dockBottom, behavior: 'smooth' });
    window.addEventListener('scroll', place, { passive: true });
    return () => window.removeEventListener('scroll', place);
  }, [docked, selectedCell, playing]);
  useLayoutEffect(() => {
    const slot = slotRef.current;
    if (slot && !docked) slot.dataset.height = String(slot.offsetHeight);
  });

  const label = (category: Category) => category.label[language];
  /** Header text without the kind prefix, since the tag above already says it. */
  const value = (category: Category) => {
    if (category.kind === 'director' || category.kind === 'actor') return category.id.slice(category.id.indexOf(':') + 1);
    if (category.kind === 'language') return label(category).replace(/-language film$| film$/, '');
    if (language === 'en' && category.kind === 'decade') return category.label.en.replace(/^Released in (the )?/, '');
    if (language === 'en' && category.kind === 'title') return category.label.en.replace(/^Title (\w)/, (_, first: string) => first.toUpperCase());
    return label(category);
  };
  const tag = (category: Category) => KIND_TAG[category.kind][language];
  /** The two seats keep their own ink throughout the board: pink X, orange O. */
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
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const typed = resolverRef.current ? resolverRef.current() : selectedMovie;
    if (selectedCell === null || !typed) return;
    // Two films can share a title (Dune, 1984 and 2021). The player only named
    // the title, so take the one that fits this square if either does.
    const fits = (candidate: Movie) => rowOf(selectedCell).matches(candidate) && columnOf(selectedCell).matches(candidate);
    const answer = fits(typed) ? typed : movies.find((candidate) => candidate.title === typed.title && !match.usedMovieIds.includes(candidate.id) && fits(candidate)) ?? typed;
    setSubmitting(true);
    try {
      const hydrated = await repository.findById(answer.id);
      const outcome = submitAnswer(match, board, selectedCell, hydrated ?? answer);
      if (!outcome.ok) return;
      if (outcome.state.history.at(-1)?.kind === 'claim') playStamp(); else playMiss();
      setMatch(outcome.state);
      setSelectedMovie(null);
      setResetKey((key) => key + 1);
      // Right or wrong, the turn changes hands: the next player picks a square of their own.
      setSelectedCell(null);
    } finally {
      setSubmitting(false);
    }
  }

  function handlePass() {
    setMatch(passTurn(match));
    setSelectedCell(null);
    setSelectedMovie(null);
    setResetKey((key) => key + 1);
  }

  const lastMove = match.history.at(-1);
  const movie = (id: string) => byId.get(id);
  const movieTitle = (id: string) => movie(id)?.title ?? id;
  const withYear = (id: string) => { const m = movie(id); return m?.releaseYear ? `${m.title} (${m.releaseYear})` : movieTitle(id); };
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

  const seat = (player: Player) => {
    const active = playing && match.turn === player;
    const won = result.status === 'won' && result.winner === player;
    const moves = match.history.map((move, index) => ({ move, number: index + 1 })).filter(({ move }) => move.player === player);
    const state = won ? t('WINNER!', 'KAZANDI!') : active ? t('YOUR TURN', 'SIRA SENDE') : playing ? t('WAITING', 'BEKLİYOR') : result.status === 'draw' ? t('DRAW', 'BERABERE') : t('BETTER LUCK', 'BİR DAHAKİNE');
    return (
      <section className={`cg-seat cg-seat-${player.toLowerCase()}`} aria-label={playerName(player)}>
        <div className={`cg-player cg-player-${player.toLowerCase()}${active ? ' is-active' : ''}${won ? ' is-winner' : ''}`} aria-current={active ? 'true' : undefined}>
          <div className="cg-player-body">
            <span className="cg-player-reel">REEL {pad(player === 'X' ? 1 : 2)}</span>
            <span className="cg-player-name">{playerName(player).toUpperCase()}</span>
            <span className="cg-player-stamp">
              <span className="cg-player-mark" aria-hidden="true"><Mark player={player} /></span>
              <span className="cg-player-state">{state}</span>
            </span>
          </div>
          <span className="cg-player-stub">
            <span className="cg-player-score" aria-label={t(`${score(player)} squares`, `${score(player)} kare`)}>{score(player)}</span>
          </span>
        </div>
        <div className="cg-log-card">
          <h2>{t('Match log', 'Maç kaydı')}</h2>
          {moves.length === 0
            ? <p className="cg-muted">{player === 'X' && match.history.length === 0 ? t(`${playerName('X')} opens the show.`, `Gösteriyi ${playerName('X')} açar.`) : t('No moves yet.', 'Henüz hamle yok.')}</p>
            : (
              <ol className="cg-log">
                {moves.map(({ move, number }) => (
                  <li key={number} className={`cg-log-${move.kind}`}>
                    <span className="cg-log-no">{pad(number)}</span>
                    <span className="cg-log-text">{move.kind === 'pass' ? t('Passed', 'Pas geçti') : withYear(move.movieId)}</span>
                    <span className="cg-log-state" aria-label={move.kind === 'claim' ? t('claimed', 'aldı') : move.kind === 'miss' ? t('missed', 'kaçırdı') : t('passed', 'pas')}>
                      {move.kind === 'claim' ? <Mark player={player} /> : move.kind === 'miss' ? t('MISS', 'YANLIŞ') : '—'}
                    </span>
                  </li>
                ))}
              </ol>
            )}
        </div>
      </section>
    );
  };

  return (
    <div className={`cinema-grid turn-${match.turn.toLowerCase()}`} lang={language}>
      <InkFilter />
      <GameHeader activeGame="filmtactoe" language={language} onLanguageChange={setLanguage} help={<>{rules}<p>{t('“Lead actor” means the first-billed actor in our catalog.', '“Başrol”, kataloğumuzda ilk sırada yazan oyuncudur.')}</p></>} />

      <main className="cg-main">
        <section className="cg-intro">
          <GameBadge number={2} name={GAME_NAME} />
          <p className="cg-eyebrow">{t('Double feature · one screen', 'Çifte gösterim · tek perde')}</p>
          <h1 className="cg-title" aria-label={GAME_NAME}><span aria-hidden="true">Film<em>TacToe</em></span></h1>
          <p className="cg-sub">{t('Name a film that fits the row and the column to claim the square. Three in a row wins.', 'Satıra ve sütuna uyan bir film yaz, kareyi kap. Üçünü yan yana dizen kazanır.')}</p>
          {import.meta.env.DEV && <p className="cg-dev"><button type="button" onClick={() => setShowAnswers((shown) => !shown)} aria-expanded={showAnswers}>
            {showAnswers ? t('Hide answers (dev)', 'Cevapları gizle (test)') : t('Show answers (dev)', 'Cevapları göster (test)')}</button></p>}
        </section>

        <div className="cg-layout">
          {seat('X')}

          <div className="cg-center">
            <div className="cg-strip">
              <span className="cg-edge cg-edge-top" aria-hidden="true"><span>GUESSIT 5219 · 35MM</span><span>GUESSIT 5219 · 35MM</span></span>
              <section ref={boardRef} className="cg-board" role="grid" aria-label={t('Board', 'Tahta')} aria-rowcount={4} aria-colcount={4}>
                <div className="cg-corner" aria-hidden="true" />
                {board.columns.map((column, index) => (
                  <div key={column.id} className="cg-cat cg-cat-col" style={{ gridColumn: index + 2, gridRow: 1 }} role="columnheader" aria-label={label(column)}>
                    <span className="cg-tag">{tag(column)}:</span>
                    <span className="cg-cat-value">{value(column)}</span>
                  </div>
                ))}
                {board.rows.map((row, index) => (
                  <div key={row.id} className="cg-cat cg-cat-row" style={{ gridColumn: 1, gridRow: index + 2 }} role="rowheader" aria-label={label(row)}>
                    <span className="cg-tag">{tag(row)}:</span>
                    <span className="cg-cat-value">{value(row)}</span>
                  </div>
                ))}
                {match.cells.map((cell, index) => {
                  const winning = result.status === 'won' && result.line.includes(index);
                  const selected = selectedCell === index;
                  const missed = lastMove?.kind === 'miss' && lastMove.cell === index;
                  const claimed = cell ? movie(cell.movieId) : undefined;
                  return (
                    <button key={missed ? `miss-${match.history.length}` : index} type="button" role="gridcell"
                      style={{ gridColumn: (index % 3) + 2, gridRow: Math.floor(index / 3) + 2 }}
                      className={`cg-cell${cell ? ` is-claimed is-${cell.owner.toLowerCase()}` : ''}${selected ? ' is-selected' : ''}${winning ? ' is-winning' : ''}${missed ? ' is-missed' : ''}`}
                      aria-pressed={selected}
                      aria-label={`${cellName(index)}: ${cell ? `${playerName(cell.owner)}, ${movieTitle(cell.movieId)}` : t('empty', 'boş')}`}
                      disabled={!playing || !!cell} onClick={() => pickCell(index)}>
                      {cell
                        ? (
                          <span className="cg-stub" aria-hidden="true">
                            <span className="cg-stub-film">
                              <span className="cg-stub-title">{movieTitle(cell.movieId)}</span>
                            </span>
                            {claimed?.releaseYear && <span className="cg-stub-year">{claimed.releaseYear}</span>}
                            <span className="cg-stub-mark"><Mark player={cell.owner} /></span>
                          </span>
                        )
                        : (
                          <>
                            <span className="cg-frame-no" aria-hidden="true">{pad(index + 1)}</span>
                            <span className="cg-plus" aria-hidden="true" />
                            <span className="cg-ghost" aria-hidden="true"><Mark player={match.turn} /></span>
                          </>
                        )}
                    </button>
                  );
                })}
              </section>
              <span className="cg-edge cg-edge-bottom" aria-hidden="true"><span>GUESSIT 5219 · 35MM</span></span>
            </div>

            <section ref={answerRef} className="cg-answer" aria-live="polite">
              {result.status === 'won' && (
                <div className={`cg-result cg-result-win is-${result.winner.toLowerCase()}`}>
                  <span className="cg-result-mark" aria-hidden="true"><Mark player={result.winner} /></span>
                  <p><small>{t('The End', 'Son')}</small>{t(`${playerName(result.winner)} wins!`, `${playerName(result.winner)} kazandı!`)}</p>
                </div>
              )}
              {result.status === 'draw' && <div className="cg-result"><p><small>{t('The End', 'Son')}</small>{t('All squares taken — it’s a draw.', 'Tüm kareler doldu — berabere.')}</p></div>}
              {playing && (
                <div ref={slotRef} className={`cg-form-slot${docked ? ' is-docked' : ''}`}><form onSubmit={handleSubmit} className="cg-form">
                  {docked && <button type="button" className="cg-dock-close" aria-label={t('Close the answer box', 'Cevap kutusunu kapat')} onClick={() => setSelectedCell(null)}>
                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" /></svg></button>}
                  <GridMovieSearch movies={movies} excludedIds={match.usedMovieIds} disabled={selectedCell === null || submitting} resetKey={resetKey}
                    label={selectedCell === null
                      ? t(`${playerName(match.turn)}: pick an empty square first`, `${playerName(match.turn)}: önce boş bir kare seç`)
                      : t(`${playerName(match.turn)}, name a film for ${cellName(selectedCell)}`, `${playerName(match.turn)}, ${cellName(selectedCell)} için film yaz`)}
                    placeholder={t('Type a film title…', 'Bir film adı yaz…')}
                    t={t} onSelect={setSelectedMovie} resolverRef={resolverRef}>
                    <div className="cg-secondary-actions">
                      <button type="button" className="cg-text-btn" onClick={handlePass}>{t('Pass Turn', 'Pas Geç')}</button>
                      <button type="button" className="cg-text-btn" onClick={startNewMatch}>{t('New Board', 'Yeni Tahta')}</button>
                    </div>
                    <button type="submit" className={`cg-submit${selectedMovie ? ' is-ready' : ''}`} disabled={selectedCell === null || !selectedMovie || submitting}>{t('Claim square', 'Kareyi al')}</button>
                  </GridMovieSearch>
                </form></div>
              )}
              {lastMove && <p className={`cg-toast cg-toast-${lastMove.kind}`} role="status">{describe(lastMove)}</p>}
              {!playing && <button type="button" className="cg-submit cg-again" onClick={startNewMatch}>{t('Play again with a new board', 'Yeni tahtayla tekrar oyna')}</button>}
            </section>

            {import.meta.env.DEV && showAnswers && playing && (
              <section className="cg-reveal cg-dev-answers" aria-label={t('Valid answers (dev)', 'Geçerli cevaplar (test)')}>
                <h2>{t('Valid answers (dev)', 'Geçerli cevaplar (test)')}</h2>
                <ol>
                  {board.solutions.map((ids, index) => (
                    <li key={index}><strong>{pad(index + 1)} · {cellName(index)}</strong>
                      {match.cells[index] ? t('Taken', 'Alındı') : ids.filter((id) => !match.usedMovieIds.includes(id)).map((id) => byId.get(id)!)
                        .sort((a, b) => (b.popularity?.wikimediaSitelinks ?? 0) - (a.popularity?.wikimediaSitelinks ?? 0))
                        .slice(0, 8).map((m) => m.releaseYear ? `${m.title} (${m.releaseYear})` : m.title).join(' · ')}</li>
                  ))}
                </ol>
              </section>
            )}
            {!playing && (
              <section className="cg-reveal" aria-labelledby="cg-reveal-title">
                <h2 id="cg-reveal-title">{t('Films that would have fit', 'Bu karelere uyan filmler')}</h2>
                <ol>
                  {board.solutions.map((ids, index) => (
                    <li key={index}><strong>{cellName(index)}</strong> {ids.map((id) => byId.get(id)!).sort((a, b) => (b.popularity?.wikimediaSitelinks ?? 0) - (a.popularity?.wikimediaSitelinks ?? 0)).slice(0, 3).map((m) => m.title).join(' · ')}</li>
                  ))}
                </ol>
              </section>
            )}
          </div>

          {seat('O')}
        </div>
      </main>

      <footer className="cg-footer">
        <span>guessit. — {t('for the love of cinema', 'sinema sevgisiyle')}</span>
        <a href="https://www.wikidata.org/wiki/Wikidata:Licensing">{t('Film data: Wikidata · CC0', 'Film verileri: Wikidata · CC0')}</a>
      </footer>

    </div>
  );
}
