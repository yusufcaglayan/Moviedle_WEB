import { BlurBattlePage } from '../games/blur-battle';
import { blurBattleFilms } from './blur-battle-services';
import { movieRepository } from './moviedle-services';

export function BlurBattleRoute() {
  return <BlurBattlePage films={blurBattleFilms} repository={movieRepository} />;
}
