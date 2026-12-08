import { voisins } from '../../models/etat.js';
import { Pouvoir } from './pouvoir.js';

export class PouvoirDuelliste extends Pouvoir {
  constructor() { super('duelliste'); }

  duelsPossibles(partie, pion, bouges) {
    return voisins(partie, pion.id)
      .filter((autre) => bouges.has(pion.id) || bouges.has(autre.id))
      .map((autre) => ({ idDuelliste: pion.id, idCible: autre.id }));
  }
}
