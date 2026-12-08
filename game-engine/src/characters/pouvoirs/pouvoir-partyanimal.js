import { actif, autresEnCourse, noter, parPouvoir, trouver } from '../../models/etat.js';
import { Pouvoir } from './pouvoir.js';

export class PouvoirPartyanimal extends Pouvoir {
  constructor() { super('partyanimal', 'debut'); }

  actionsDebut() { return [{ type: 'RASSEMBLER' }]; }

  bonusDeplacement(partie, pion) {
    return partie.joueurs.filter((p) => p.id !== pion.id &&
      p.etat !== 'elimine' && p.position <= 30 && p.position === pion.position).length;
  }

  rassembler(partie, { gestionnaireTour, deplacement }) {
    const preparation = gestionnaireTour.preparerDebut(partie);
    const p = actif(preparation.partie);
    let suite = noter(preparation.partie, 'RASSEMBLEMENT', { cause: parPouvoir('partyanimal') });
    // Les autres avancent ou reculent un par un; tous leurs effets sont résolus.
    for (const autre of autresEnCourse(preparation.partie, p.id)) {
      if (suite.finie) break;
      const direction = Math.sign(p.position - trouver(suite, autre.id).position);
      suite = deplacement.deplacer(suite, autre.id, direction, {
        cause: parPouvoir('partyanimal'), muet: true, autoriserArrivee: false,
      });
    }
    return gestionnaireTour.terminerDebut(suite, preparation.sautePrincipal);
  }
}
