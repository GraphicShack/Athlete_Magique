import { actif, changerTour, noter, parPouvoir, placer, trouver } from '../../models/etat.js';
import { Pouvoir } from './pouvoir.js';

export class PouvoirFlipflop extends Pouvoir {
  constructor() { super('flipflop', 'lancer'); }

  actionsLancer({ de, cibles }) {
    return de.lancers === 0
      ? [{ type: 'LANCER' }, ...(cibles.length ? [{ type: 'ECHANGER', ciblesPossibles: cibles }] : [])]
      : null;
  }

  echanger(partie, cible, { deplacement }) {
    const p = actif(partie);
    const positionCible = trouver(partie, cible).position;
    // Deux placements sans effet entre eux : l'échange est simultané.
    let suite = placer(placer(partie, p.id, positionCible), cible, p.position);
    suite = noter(suite, 'ECHANGE', { cible, cause: parPouvoir('flipflop') });
    suite = deplacement.sArreter(suite, cible);
    return changerTour(suite, { etape: 'fin' });
  }
}
