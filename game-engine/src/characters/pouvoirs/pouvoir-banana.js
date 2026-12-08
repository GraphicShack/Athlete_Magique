import { parPouvoir } from '../../models/etat.js';
import { Pouvoir } from './pouvoir.js';

export class PouvoirBanana extends Pouvoir {
  constructor() { super('banana'); }

  apresDeplacement(partie, pion, mouvement, { deplacement }) {
    return pion.id !== mouvement.id && mouvement.depasses.includes(pion.id)
      ? deplacement.trebucher(partie, mouvement.id, parPouvoir('banana')) : partie;
  }
}
