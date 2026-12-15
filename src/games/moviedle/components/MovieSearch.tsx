import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import type { Movie, MovieRepository } from '../../../data/movies';
import { translator, type TicketLanguage } from '../../../shared/ui/movie-ticket/language';

interface Props {
  repository: MovieRepository;
  guessedIds: readonly string[];
  disabled: boolean;
  onSelect: (movie: Movie | null) => void;
  language?: TicketLanguage;
}

/** Seçim ve gönderim ayrı: Enter bir öneriyi seçer, formu ayrıca göndeririz. */
export function MovieSearch({ repository, guessedIds, disabled, onSelect, language = 'en' }: Props) {
  const t = translator(language);
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<'below' | 'above'>('below');
  const [active, setActive] = useState(0);
  const [result, setResult] = useState<{ query: string; movies: readonly Movie[]; error: boolean }>({ query: '', movies: [], error: false });
  useEffect(() => {
    let current = true;
    repository.searchByTitle(query).then((movies) => {
      if (current) setResult({ query, movies, error: false });
    }).catch(() => {
      if (current) setResult({ query, movies: [], error: true });
    });
    return () => { current = false; };
  }, [query, repository]);

  const options = result.query === query ? result.movies.filter((movie) => !guessedIds.includes(movie.id)).slice(0, 15) : [];
  const expanded = open && query.trim().length > 0 && !disabled;
  const activeOption = options[active];
  function choose(movie: Movie) {
    setQuery(movie.title);
    setOpen(false);
    onSelect(movie);
  }
  function updatePlacement() {
    const input = inputRef.current;
    if (!input) return;
    const rect = input.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom;
    const above = rect.top;
    setPlacement(below < 220 && above > below ? 'above' : 'below');
  }
  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      setActive((index) => options.length ? (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length : 0);
    } else if (event.key === 'Enter' && expanded) {
      event.preventDefault();
      if (activeOption) choose(activeOption);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  }
  return (
    <div className="movie-search" data-placement={placement} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <label htmlFor={`${id}-input`}>{t('Search for a film', 'Film adı ara')}</label>
      <div className="movie-search-field">
      <svg className="movie-search-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
      <input ref={inputRef} id={`${id}-input`} placeholder={t('e.g. Inception', 'örn. Inception')} type="search" role="combobox" autoComplete="off" autoFocus={guessedIds.length > 0 && !disabled && !(typeof window !== 'undefined' && window.matchMedia?.('(max-width: 760px)').matches)}
        value={query} disabled={disabled} aria-autocomplete="list" aria-expanded={expanded}
        aria-controls={`${id}-results`} aria-describedby={`${id}-help`}
        aria-activedescendant={expanded && activeOption ? `${id}-${activeOption.id}` : undefined}
        onChange={(event) => { setQuery(event.target.value); setOpen(true); setActive(0); onSelect(null); updatePlacement(); }}
        onFocus={() => { setOpen(true); updatePlacement(); }} onKeyDown={handleKey} />
      <ul id={`${id}-results`} role="listbox" aria-label={t('Film suggestions', 'Film önerileri')} hidden={!expanded}>
        {options.map((movie, index) => (
          <li id={`${id}-${movie.id}`} key={movie.id} role="option" aria-selected={index === active}
            onPointerDown={(event) => event.preventDefault()} onPointerMove={() => setActive(index)}
            onClick={() => choose(movie)}>
            {movie.title} ({movie.releaseYear ?? t('Year unknown', 'Yıl bilinmiyor')})
          </li>
        ))}
      </ul>
      </div>
      <p id={`${id}-help`} className="search-help">{t('Select a film, then press Guess. Keyboard: ↑ ↓, Enter, Escape.', 'Listeden film seçin, ardından Tahmin et düğmesini kullanın. Klavye: ↑ ↓, Enter, Escape.')}</p>
      {expanded && <p role="status">{result.query !== query ? t('Searching…', 'Aranıyor…') : result.error ? t('Search failed. Try again.', 'Arama yapılamadı. Yeniden deneyin.') : options.length === 0 ? t('No new films match your search.', 'Yeni tahmin için eşleşen film yok.') : `${options.length} ${t('suggestions', 'öneri')}${result.movies.length > 15 ? t('; narrow your search for more results', '; daha fazla sonuç için aramayı daraltın') : ''}.`}</p>}
    </div>
  );
}
