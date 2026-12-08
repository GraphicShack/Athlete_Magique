import { voisins } from '../../models/etat.js';
import { Pouvoir } from './pouvoir.js';

export class PouvoirBouche extends Pouvoir {
  constructor() { super('bouche'); }

  apresDeplacement(partie, pion, mouvement, services) {
    return pion.id === mouvement.id ? this.apresArret(partie, pion, services) : partie;
  }

  apresArret(partie, pion, { deplacement }) {
    const surCase = voisins(partie, pion.id);
    return surCase.length === 1 ? deplacement.eliminer(partie, surCase[0].id, pion.id) : partie;
  }
}
