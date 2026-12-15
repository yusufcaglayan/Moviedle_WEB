import { BoxOfficePage } from '../games/box-office';
import { boxOfficeFilms } from './box-office-services';

export function BoxOfficeRoute() {
  return <BoxOfficePage films={boxOfficeFilms} />;
}
