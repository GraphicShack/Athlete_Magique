import { CASES_ETOILE, POINTAGE } from '../rules/constantes.js';
import {
  changerJoueur, changerProprietaire, modifierPoints, noter,
  parCase, trouver,
} from '../models/etat.js';

/** Les étoiles, les rochers et l'arrivée sont des règles indépendantes des pouvoirs. */
export class ReglesCases {
  appliquer(partie, id, { deplacement }) {
    const p = trouver(partie, id);
    if (CASES_ETOILE.includes(p.position)) {
      let suite = modifierPoints(partie, id, 1);
      suite = changerJoueur(suite, id, { etoiles: p.etoiles + 1 });
      return noter(suite, 'POINTS', {
        acteur: id, cause: parCase('etoile'), details: { points: 1, raison: 'case Étoile' },
      });
    }
    return partie.rochers.includes(p.position)
      ? deplacement.trebucher(partie, id, parCase('rocher')) : partie;
  }

  arriver(partie, id, { deplacement }) {
    if (partie.finie || partie.arrivees.includes(id)) return partie;
    const place = partie.arrivees.length + 1;
    if (place > 2) return partie;
    const valeur = POINTAGE[partie.course.numero][place === 1 ? 'premiere' : 'deuxieme'];
    const p = trouver(partie, id);
    let suite = modifierPoints(partie, id, valeur);
    suite = changerJoueur(suite, id, { place, pointsCourse: p.pointsCourse + valeur });
    if (place === 1) {
      suite = changerProprietaire(suite, id, { victoires: p.victoires + 1 });
    }
    suite = { ...suite, arrivees: [...suite.arrivees, id] };
    suite = noter(suite, 'ARRIVEE', { acteur: id, details: { rang: place } });
    suite = noter(suite, 'POINTS', {
      acteur: id, details: { points: valeur, raison: place === 1 ? '1re place' : '2e place' },
    });
    return deplacement.verifierFin(suite);
  }
}
