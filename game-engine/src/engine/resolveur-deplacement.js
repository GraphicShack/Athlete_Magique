import { CASE_ARRIVEE, NOMBRE_CASES } from '../rules/constantes.js';
import {
  autresEnCourse, changerJoueur, enCourse, modifierPoints,
  noter, ordreDepuisActif, parPouvoir, trouver,
} from '../models/etat.js';
import { exiger } from '../utils/erreurs.js';
import { ReglesCases } from './regles-cases.js';

/** Résout chaque déplacement secondaire avant de reprendre les effets en attente. */
export class ResolveurDeplacement {
  constructor({ pouvoirs, reglesCases = new ReglesCases() }) {
    this.pouvoirs = pouvoirs;
    this.reglesCases = reglesCases;
  }

  verifierFin(partie) {
    if (partie.finie) return partie;
    if (partie.arrivees.length < 2 && partie.joueurs.some(enCourse)) return partie;
    const finie = { ...partie, finie: true, duel: null, duelsEnAttente: [], bouges: [] };
    return noter(finie, 'COURSE_FIN', {
      acteur: null, details: { numero: partie.course.numero },
    });
  }

  trebucher(partie, id, cause = null) {
    const p = trouver(partie, id);
    if (!enCourse(p) || p.etat === 'tombe' || partie.finie) return partie;
    return noter(changerJoueur(partie, id, { etat: 'tombe' }), 'TREBUCHE', {
      acteur: id, cause, details: { case: p.position },
    });
  }

  eliminer(partie, id, par) {
    const p = trouver(partie, id);
    if (!enCourse(p) || partie.finie) return partie;
    // Un éliminé ne garde pas les points Étoile gagnés pendant cette course.
    let suite = modifierPoints(partie, id, -p.etoiles);
    suite = changerJoueur(suite, id, { etat: 'elimine', etoiles: 0 });
    return this.verifierFin(noter(suite, 'ELIMINE', {
      acteur: par, cible: id, cause: parPouvoir('bouche'),
    }));
  }

  /** Une téléportation n'active que le pouvoir d'arrêt du pion déplacé. */
  sArreter(partie, id) {
    const pion = trouver(partie, id);
    if (partie.finie || !enCourse(pion)) return partie;
    return this.pouvoirs.obtenir(pion.idPersonnage)
      .apresArret(partie, pion, { deplacement: this });
  }

  deplacer(partie, id, cases, {
    cause = null, muet = false, autoriserArrivee = true,
  } = {}) {
    exiger(Number.isInteger(cases), 'Le déplacement doit être un entier.', 'DEPLACEMENT_INVALIDE');
    const p = trouver(partie, id);
    if (partie.finie || !enCourse(p) || cases === 0) return partie;
    const depart = p.position;
    const limite = autoriserArrivee ? CASE_ARRIVEE : NOMBRE_CASES;
    const arrivee = Math.max(0, Math.min(depart + cases, limite));
    if (arrivee === depart) return partie;

    // Les positions exactement égales au départ ou à l'arrivée ne sont pas dépassées.
    const depasses = cases > 0 ? autresEnCourse(partie, id)
      .filter((autre) => autre.position > depart && autre.position < arrivee)
      .map((autre) => autre.id) : [];
    let suite = {
      ...changerJoueur(partie, id, { position: arrivee }),
      bouges: [...partie.bouges, id],
    };
    if (!muet) {
      suite = noter(suite, arrivee > depart ? 'DEPLACEMENT' : 'RECUL', {
        acteur: id, cause,
        details: { de: depart, a: arrivee, cases: Math.abs(arrivee - depart) },
      });
    }

    // 1. Effet de case (ou arrivée) avant TOUS les pouvoirs.
    suite = arrivee === CASE_ARRIVEE
      ? this.reglesCases.arriver(suite, id, { deplacement: this })
      : this.reglesCases.appliquer(suite, id, { deplacement: this });
    // 2. Pouvoir de l'actif, puis ceux des autres dans l'ordre de jeu.
    // Les déplacements secondaires se terminent entièrement avant la reprise.
    for (const personnage of ordreDepuisActif(suite)) {
      if (suite.finie) break;
      // Le premier arrivé termine les effets de son déplacement, dont le recul du Centaure.
      const vientDArriver = personnage.id === id && arrivee === CASE_ARRIVEE;
      if (!vientDArriver && !enCourse(trouver(suite, personnage.id))) continue;
      suite = this.pouvoirs.obtenir(personnage.idPersonnage)
        .apresDeplacement(suite, personnage, { id, depasses }, { deplacement: this });
    }
    return suite;
  }
}
