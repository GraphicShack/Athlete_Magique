import { Pouvoir } from './pouvoir.js';

export class PouvoirLievre extends Pouvoir {
  constructor() { super('lievre', 'deplacement'); }

  bonusDeplacement() { return 2; }

  sauteTour(partie, pion, { autresEnCourse }) {
    const autres = autresEnCourse(partie, pion.id);
    return autres.length > 0 && autres.every((autre) => autre.position < pion.position);
  }
}
