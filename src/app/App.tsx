import { MoviedlePage } from '../games/moviedle/MoviedlePage';
import { movieRepository, moviedleManifest } from './moviedle-services';

export function App() {
  return <MoviedlePage repository={movieRepository} manifest={moviedleManifest} />;
}
