import { CinemaGridPage } from '../games/cinema-grid-xox';
import { cinemaGridCategories, cinemaGridMovies, cinemaGridRepository } from './cinema-grid-services';

/** ?board=<number> replays a specific board (handy for sharing and testing). */
function boardFromUrl(): number | undefined {
  const value = Number(new URLSearchParams(window.location.search).get('board'));
  return Number.isInteger(value) && value > 0 ? value : undefined;
}

export function CinemaGridRoute() {
  return <CinemaGridPage repository={cinemaGridRepository} movies={cinemaGridMovies} categories={cinemaGridCategories} seed={boardFromUrl()} />;
}
