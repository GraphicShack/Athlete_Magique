import { ordreDepuisActif, parPouvoir } from '../../models/etat.js';
import { Pouvoir } from './pouvoir.js';

export class PouvoirCentaure extends Pouvoir {
  constructor() { super('centaure', 'deplacement'); }

  apresDeplacement(partie, pion, mouvement, { deplacement }) {
    if (pion.id !== mouvement.id || !mouvement.depasses.length) return partie;
    // Chaque recul est un déplacement distinct : résoudre intégralement ses effets.
    const ordre = ordreDepuisActif(partie).map((c) => c.id);
    const depasses = [...mouvement.depasses].sort((a, b) => ordre.indexOf(a) - ordre.indexOf(b));
    return depasses.reduce((suite, cible) => deplacement.deplacer(suite, cible, -2,
      { cause: parPouvoir('centaure') }), partie);
  }
}
