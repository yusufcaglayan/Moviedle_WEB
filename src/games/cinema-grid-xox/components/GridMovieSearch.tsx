import { useDeferredValue, useEffect, useId, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { Movie } from '../../../data/movies';
import { buildTitleIndex, matchTitle } from '../domain/title-match';

interface Props {
  readonly movies: readonly Movie[];
  /** Films already named in this match; they are never matched again. */
  readonly excludedIds: readonly string[];
  readonly disabled: boolean;
  readonly label: string;
  readonly t: (english: string, turkish: string) => string;
  readonly onSelect: (movie: Movie | null) => void;
  /** Changing this key clears the field (after an answer). */
  readonly resetKey: number;
  /** Rendered beside the input (the submit button). */
  readonly children?: ReactNode;
}

/**
 * One text box, no suggestion list: the typed title is resolved to the single
 * film the player most likely meant (typos allowed), shown under the box.
 */
export function GridMovieSearch({ movies, excludedIds, disabled, label, t, onSelect, resetKey, children }: Props) {
  const id = useId();
  const index = useMemo(() => buildTitleIndex(movies), [movies]);
  const [query, setQuery] = useState('');
  const [lastReset, setLastReset] = useState(resetKey);
  if (lastReset !== resetKey) {
    setLastReset(resetKey);
    setQuery('');
  }
  const deferred = useDeferredValue(query);
  const match = useMemo(() => matchTitle(index, deferred, excludedIds), [index, deferred, excludedIds]);
  const typed = deferred.trim().length >= 2;

  useEffect(() => { onSelect(match?.movie ?? null); }, [match, onSelect]);

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    // Tab or → at the end fills in the recognised title.
    const atEnd = event.currentTarget.selectionStart === query.length;
    if (match && (event.key === 'Tab' || (event.key === 'ArrowRight' && atEnd)) && query !== match.movie.title) {
      event.preventDefault();
      setQuery(match.movie.title);
    }
  }

  return (
    <div className="cg-search">
      <label htmlFor={`${id}-input`}>{label}</label>
      <div className="cg-search-row">
        <div className="cg-search-field">
          <input id={`${id}-input`} type="text" autoComplete="off" spellCheck={false} enterKeyHint="go"
            value={query} disabled={disabled} aria-describedby={`${id}-match`}
            placeholder={t('Type a film title…', 'Film adını yaz…')}
            onChange={(event) => setQuery(event.target.value)} onKeyDown={handleKey} />
        </div>
        {children}
      </div>
      <p id={`${id}-match`} className={`cg-match${typed ? (match ? ' is-found' : ' is-missing') : ''}`} aria-live="polite">
        {!typed || disabled
          ? t('Typos are fine — we’ll work out which film you mean.', 'Yazım hatası sorun değil, hangi filmi kastettiğini anlarız.')
          : match
            ? (<><span className="cg-match-icon" aria-hidden="true">🎬</span><span>{t('You mean:', 'Anlaşılan:')} <strong>{match.movie.title}</strong>{match.movie.releaseYear ? ` (${match.movie.releaseYear})` : ''}</span></>)
            : t('No film recognised yet — keep typing.', 'Henüz bir film tanınmadı, yazmaya devam et.')}
      </p>
    </div>
  );
}
