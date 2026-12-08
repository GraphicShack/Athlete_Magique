import { changerTour, noter, parPouvoir } from '../../models/etat.js';
import { Pouvoir } from './pouvoir.js';

export class PouvoirScientifique extends Pouvoir {
  constructor() { super('scientifique', 'lancer'); }

  actionsLancer({ de }) {
    return de.lancers > 0 ? [{ type: 'DOUBLER' }, { type: 'GARDER' }] : null;
  }

  attendChoixDuDe() { return true; }
  mouvementAvecBonus() { return false; }

  doubler(partie, { gestionnaireTour }) {
    const cases = partie.tour.de.valeur * 2;
    let suite = noter(partie, 'DEPLACEMENT_DOUBLE', {
      cause: parPouvoir('scientifique'), details: { cases },
    });
    suite = gestionnaireTour.fixerCases(suite, cases);
    return changerTour(suite, { trebucheApres: true });
  }
}
