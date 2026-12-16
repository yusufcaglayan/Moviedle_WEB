import { ActordlePage } from '../games/actordle';
import { actorData } from './actordle-services';

export function ActordleRoute() {
  return <ActordlePage data={actorData} />;
}
