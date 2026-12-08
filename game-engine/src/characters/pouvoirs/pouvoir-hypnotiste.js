import { actif, noter, parPouvoir, placer } from '../../models/etat.js';
import { Pouvoir } from './pouvoir.js';

export class PouvoirHypnotiste extends Pouvoir {
  constructor() { super('hypnotiste', 'debut'); }

  actionsDebut({ cibles }) {
    return cibles.length
      ? [{ type: 'HYPNOTISER', ciblesPossibles: cibles }, { type: 'PASSER_POUVOIR' }]
      : [{ type: 'COMMENCER' }];
  }

  hypnotiser(partie, cible, { gestionnaireTour, deplacement }) {
    const preparation = gestionnaireTour.preparerDebut(partie);
    const position = actif(preparation.partie).position;
    let suite = noter(preparation.partie, 'HYPNOSE', { cible, cause: parPouvoir('hypnotiste') });
    suite = placer(suite, cible, position);
    suite = noter(suite, 'TELEPORTATION', {
      acteur: cible, cause: parPouvoir('hypnotiste'), details: { a: position },
    });
    // La téléportation ne vaut pas déplacement, mais B.O.U.C.H.E. peut s'arrêter.
    suite = deplacement.sArreter(suite, cible);
    return gestionnaireTour.terminerDebut(suite, preparation.sautePrincipal);
  }
}
