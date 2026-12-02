import { useState } from 'react';
import { movieRepository, moviedleManifest } from '../app/moviedle-services';
import { MoviedlePage } from '../games/moviedle/MoviedlePage';
import { getDailyPuzzle } from '../games/moviedle/domain/daily';
import { browserStorage } from '../games/moviedle/session';
import { storageKey } from '../games/moviedle/storage';
import { createPlaygroundStorage } from './playground-storage';
import './moviedle-playground.css';

/** DEV-only wrapper: same real puzzle, repository, rules and ticket animations. */
export function MoviedlePlayground() {
  const [generation, setGeneration] = useState(0);
  const [storage] = useState(() => createPlaygroundStorage(browserStorage()));
  const [error, setError] = useState('');
  function reset() {
    const puzzle = getDailyPuzzle(new Date(), moviedleManifest);
    if (!puzzle) { setError('No scheduled puzzle to reset. / Sıfırlanacak bulmaca yok.'); return; }
    try {
      storage.setItem(storageKey(puzzle), '');
      setError('');
      setGeneration((value) => value + 1);
    } catch {
      setError('Test storage is blocked. / Test kaydına erişim engellenmiş.');
    }
  }
  return <>
    <aside className="playground-toolbar" aria-label="Test playground controls"><div><strong>TEST PLAYGROUND · DEVELOPMENT ONLY</strong><p>Reset guesses, hints and revealed answers as often as you want. Daily progress is separate.<br />İstediğin kadar sıfırla ve tekrar oyna. Günlük oyun kaydın ayrıdır.<br />Blocked storage uses memory; refreshing can clear test progress.</p></div><button type="button" onClick={reset}>Reset test game / Testi sıfırla</button><a href="/moviedle">Back to daily game</a>{error && <p role="alert">{error}</p>}</aside>
    <MoviedlePage key={generation} repository={movieRepository} manifest={moviedleManifest} progressStorage={storage} />
  </>;
}
