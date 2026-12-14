import { useDeferredValue, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import type { Movie } from '../../../data/movies';
import { normalizeTitle } from '../../../data/movies/local-movie-repository';
import { buildTitleIndex, rankTitles } from '../domain/title-match';

interface Props {
  readonly movies: readonly Movie[];
  /** Films already named in this match; they are never matched again. */
  readonly excludedIds: readonly string[];
  readonly disabled: boolean;
  readonly label: string;
  readonly placeholder: string;
  readonly t: (english: string, turkish: string) => string;
  readonly onSelect: (movie: Movie | null) => void;
  /** Changing this key clears the field (after an answer). */
  readonly resetKey: number;
  /** Rendered beside the input (the submit button). */
  readonly children?: ReactNode;
  /**
   * Only an explicitly selected, still-current film can be submitted. Typing
   * another query immediately invalidates it, even during deferred searching.
   */
  readonly resolverRef?: RefObject<(() => Movie | null) | null>;
}

/**
 * Title-only combobox. Never silently picks the top fuzzy match, and never
 * shows years or metadata that would reveal whether a film fits the square.
 */
export function GridMovieSearch({ movies, excludedIds, disabled, label, placeholder, t, onSelect, resetKey, children, resolverRef }: Props) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const index = useMemo(() => buildTitleIndex(movies), [movies]);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Movie | null>(null);
  const [open, setOpen] = useState(false);
  const [above, setAbove] = useState(false);
  const [active, setActive] = useState(-1);
  const [lastReset, setLastReset] = useState(resetKey);
  if (lastReset !== resetKey) {
    setLastReset(resetKey);
    setQuery('');
    setPicked(null);
    setOpen(false);
    setActive(-1);
  }
  const deferred = useDeferredValue(query);
  const results = useMemo(() => {
    // Same-title remakes stay one option: the existing game resolves the
    // edition against the square. Distinct sequel titles must stay visible.
    const titles = new Set<string>();
    return rankTitles(index, deferred, excludedIds, 12).filter(({ movie }) => {
      const key = normalizeTitle(movie.title);
      if (titles.has(key)) return false;
      titles.add(key);
      return true;
    }).slice(0, 5);
  }, [index, deferred, excludedIds]);
  const typed = normalizeTitle(query).replace(/ /g, '').length >= 2;
  const pending = query !== deferred;
  const selected = !disabled && picked && query === picked.title && !excludedIds.includes(picked.id) ? picked : null;
  const expanded = !disabled && open && typed;
  const activeOption = expanded && !pending ? results[active] : undefined;

  useEffect(() => { onSelect(selected); }, [selected, onSelect]);
  useEffect(() => {
    if (!resolverRef) return;
    resolverRef.current = () => selected;
    return () => { resolverRef.current = null; };
  }, [resolverRef, selected]);
  useEffect(() => {
    if (activeOption) listRef.current?.querySelector<HTMLElement>(`[data-active="true"]`)?.scrollIntoView({ block: 'nearest' });
  }, [activeOption]);
  useLayoutEffect(() => {
    if (!expanded) return;
    function positionDropdown() {
      const field = inputRef.current?.getBoundingClientRect();
      const dropdown = dropdownRef.current;
      if (!field || !dropdown) return;
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop ?? 0;
      const bottom = top + (viewport?.height ?? window.innerHeight);
      const headerBottom = inputRef.current?.closest('.cinema-grid')?.querySelector('.game-header')?.getBoundingClientRect().bottom ?? top;
      const spaceBelow = bottom - field.bottom - 12;
      const spaceAbove = field.top - Math.max(top, headerBottom) - 12;
      const naturalHeight = (dropdown.firstElementChild?.getBoundingClientRect().height ?? 44)
        + Math.min(listRef.current?.scrollHeight ?? 0, window.innerHeight * 0.45) + 2;
      const openAbove = spaceBelow < naturalHeight && spaceAbove > spaceBelow;
      dropdown.style.maxHeight = `${Math.max(0, openAbove ? spaceAbove : spaceBelow)}px`;
      setAbove(openAbove);
    }
    positionDropdown();
    window.addEventListener('resize', positionDropdown);
    window.visualViewport?.addEventListener('resize', positionDropdown);
    return () => {
      window.removeEventListener('resize', positionDropdown);
      window.visualViewport?.removeEventListener('resize', positionDropdown);
    };
  }, [expanded, pending, results]);

  function changeQuery(value: string) {
    setQuery(value);
    setPicked(null);
    setActive(-1);
    setOpen(true);
    onSelect(null);
  }

  function choose(movie: Movie) {
    if (disabled || pending || excludedIds.includes(movie.id)) return;
    inputRef.current?.focus({ preventScroll: true });
    setQuery(movie.title);
    setPicked(movie);
    setActive(-1);
    setOpen(false);
    onSelect(movie);
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      if (pending || results.length === 0) return;
      setActive((current) => !expanded || current < 0
        ? event.key === 'ArrowDown' ? 0 : results.length - 1
        : (current + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      setActive(-1);
    } else if (event.key === 'Tab') {
      setOpen(false);
      setActive(-1);
    } else if (event.key === 'Enter' && (expanded || !selected)) {
      // First Enter chooses a visible option; it never spends a turn.
      event.preventDefault();
      if (pending) return;
      const option = activeOption ?? (expanded ? results[0] : undefined);
      if (option) choose(option.movie);
      else setOpen(true);
    }
  }

  const guidance = disabled
    ? t('Pick an empty square to start your search.', 'Aramaya başlamak için boş bir kare seç.')
    : selected
      ? t('Film selected. Ready to claim your square.', 'Film seçildi. Kareyi almak için hazırsın.')
      : !typed
        ? t('Type a film title, then choose from the matches.', 'Bir film adı yaz, ardından eşleşmelerden seç.')
        : pending
          ? t('Searching…', 'Aranıyor…')
          : results.length
            ? t('Choose your film. Enter selects; it doesn’t submit your turn.', 'Filmini seç. Enter seçer; hamleni göndermez.')
            : t('No matching films. Try another spelling or the full title.', 'Eşleşen film yok. Başka bir yazım veya tam film adını dene.');

  return (
    <div className="cg-search">
      <label htmlFor={`${id}-input`}>{label}</label>
      <div className="cg-search-row">
        <div className={`cg-search-field${selected ? ' has-selection' : ''}`}
          onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setActive(-1); } }}>
          <svg className="cg-search-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></svg>
          <input ref={inputRef} id={`${id}-input`} type="text" role="combobox" aria-autocomplete="list" aria-haspopup="listbox"
            aria-expanded={expanded} aria-controls={expanded ? `${id}-list` : undefined}
            aria-activedescendant={activeOption ? `${id}-option-${activeOption.movie.id}` : undefined}
            autoComplete="off" spellCheck={false} enterKeyHint={selected ? 'go' : 'search'}
            value={query} disabled={disabled} aria-describedby={`${id}-help`}
            placeholder={placeholder}
            onChange={(event) => changeQuery(event.target.value)} onKeyDown={handleKey}
            onFocus={() => { if (!selected) setOpen(true); }} onClick={() => { if (!selected) setOpen(true); }} />
          {query && !disabled && <button type="button" className="cg-search-clear" aria-label={t('Clear film search', 'Film aramasını temizle')}
            onClick={() => { changeQuery(''); inputRef.current?.focus(); }}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" /></svg></button>}
          {expanded && (
            <div ref={dropdownRef} className={`cg-search-dropdown${above ? ' is-above' : ''}`}>
              <div className="cg-search-heading" aria-hidden="true"><span>{t('Matching films', 'Eşleşen filmler')}</span><span>{t('Select one', 'Birini seç')}</span></div>
              <ul ref={listRef} id={`${id}-list`} className="cg-search-options" role="listbox" aria-label={t('Matching films', 'Eşleşen filmler')} aria-busy={pending}>
                {!pending && results.map(({ movie }, position) => (
                  <li key={movie.id} role="presentation"><button type="button" role="option" tabIndex={-1}
                    id={`${id}-option-${movie.id}`} aria-selected={active === position} data-active={active === position}
                    className="cg-search-option" onMouseDown={(event) => event.preventDefault()} onClick={() => choose(movie)}>
                    <span>{movie.title}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8 3 3 6-6" /></svg>
                  </button></li>
                ))}
              </ul>
              {(pending || results.length === 0) && <p className="cg-search-empty">{pending ? t('Searching…', 'Aranıyor…') : t('No matching films. Try the full title or a different spelling.', 'Eşleşen film yok. Tam film adını veya farklı bir yazımı dene.')}</p>}
            </div>
          )}
        </div>
        <div className="cg-search-actions">{children}</div>
      </div>
      <p id={`${id}-help`} className={`cg-search-help${selected ? ' is-selected' : ''}`} role="status">{guidance}</p>
    </div>
  );
}
