import { boxOfficeFilms } from './box-office-services';
import { playablePool, type BlurBattleFilm } from '../games/blur-battle';

export const blurBattleFilms: readonly BlurBattleFilm[] = playablePool(boxOfficeFilms);
