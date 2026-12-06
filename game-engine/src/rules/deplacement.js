/**
 * Un « déplacement » peut déclencher étoiles, rochers, dépassements et pouvoirs.
 * Une téléportation (models/etat.js) ne déclenche que les effets d'arrêt applicables.
 * Les effets secondaires sont résolus immédiatement, avant l'effet suivant.
 */
import { CASES_ETOILE, CASE_ARRIVEE, NOMBRE_CASES, POINTAGE } from './constantes.js';
import {
  autresEnCourse, changerJoueur, changerProprietaire, enCourse, modifierPoints,
  noter, ordreDepuisActif, parCase, parPouvoir, trouver, voisins,
} from '../models/etat.js';
import { exiger } from '../utils/erreurs.js';

export function verifierFin(partie) {
  if (partie.finie) return partie;
  if (partie.arrivees.length < 2 && partie.joueurs.some(enCourse)) return partie;
  const finie = { ...partie, finie: true, duel: null, duelsEnAttente: [], bouges: [] };
  return noter(finie, 'COURSE_FIN', {
    acteur: null, details: { numero: partie.course.numero },
  });
}

export function trebucher(partie, id, cause = null) {
  const p = trouver(partie, id);
  if (!enCourse(p) || p.etat === 'tombe' || partie.finie) return partie;
  return noter(changerJoueur(partie, id, { etat: 'tombe' }), 'TREBUCHE', {
    acteur: id, cause, details: { case: p.position },
  });
}

function eliminer(partie, id, par) {
  const p = trouver(partie, id);
  if (!enCourse(p) || partie.finie) return partie;
  // Un éliminé ne garde pas les points Étoile gagnés pendant cette course.
  let suite = modifierPoints(partie, id, -p.etoiles);
  suite = changerJoueur(suite, id, { etat: 'elimine', etoiles: 0 });
  return verifierFin(noter(suite, 'ELIMINE', {
    acteur: par, cible: id, cause: parPouvoir('bouche'),
  }));
}

/** Seul B.O.U.C.H.E. qui s'arrête lui-même peut éliminer. */
export function sArreter(partie, id) {
  const p = trouver(partie, id);
  if (partie.finie || p.idPersonnage !== 'bouche' || !enCourse(p)) return partie;
  const surCase = voisins(partie, id);
  return surCase.length === 1 ? eliminer(partie, surCase[0].id, id) : partie;
}

function arriver(partie, id) {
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
  return verifierFin(suite);
}

function effetDeLaCase(partie, id) {
  const p = trouver(partie, id);
  if (CASES_ETOILE.includes(p.position)) {
    let suite = modifierPoints(partie, id, 1);
    suite = changerJoueur(suite, id, { etoiles: p.etoiles + 1 });
    return noter(suite, 'POINTS', {
      acteur: id, cause: parCase('etoile'), details: { points: 1, raison: 'case Étoile' },
    });
  }
  return partie.rochers.includes(p.position) ? trebucher(partie, id, parCase('rocher')) : partie;
}

function appliquerPouvoir(partie, p, mouvement) {
  if (partie.finie || !enCourse(trouver(partie, p.id))) return partie;
  if (p.idPersonnage === 'banana' && p.id !== mouvement.id && mouvement.depasses.includes(p.id)) {
    return trebucher(partie, mouvement.id, parPouvoir('banana'));
  }
  if (p.idPersonnage === 'centaure' && p.id === mouvement.id && mouvement.depasses.length) {
    // Chaque recul est un déplacement distinct : résoudre intégralement ses effets.
    const ordre = ordreDepuisActif(partie).map((c) => c.id);
    const depasses = [...mouvement.depasses].sort((a, b) => ordre.indexOf(a) - ordre.indexOf(b));
    return depasses.reduce((suite, cible) => deplacer(suite, cible, -2,
      { cause: parPouvoir('centaure') }), partie);
  }
  if (p.idPersonnage === 'bouche' && p.id === mouvement.id) {
    return sArreter(partie, mouvement.id);
  }
  return partie;
}

export function deplacer(partie, id, cases, {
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
  suite = arrivee === CASE_ARRIVEE ? arriver(suite, id) : effetDeLaCase(suite, id);
  // 2. Pouvoir de l'actif, puis 3. ceux des autres dans l'ordre de jeu.
  // Les déplacements secondaires se terminent entièrement avant la reprise.
  for (const personnage of ordreDepuisActif(suite)) {
    if (suite.finie) break;
    suite = appliquerPouvoir(suite, personnage, { id, depasses });
  }
  return suite;
}
