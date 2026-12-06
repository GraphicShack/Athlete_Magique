/** Orchestrateur des étapes de tour et point d'entrée des actions du serveur. */
import { RELANCES_MAX, DEBUT_DE_TOUR } from './constantes.js';
import {
  actif, autresEnCourse, changerJoueur, changerTour, enCourse, noter,
  parPouvoir, placer, trouver,
} from '../models/etat.js';
import { ETAPE_DU_POUVOIR, bonusDeplacement } from '../characters/pouvoirs.js';
import { lancerUnDe } from '../utils/aleatoire.js';
import { exiger } from '../utils/erreurs.js';
import { deplacer, sArreter, trebucher } from './deplacement.js';
import { finirDuel, proposerDuels, repondreAuDuel } from './duel.js';

function lievreSeulEnTete(partie) {
  const p = actif(partie);
  const autres = autresEnCourse(partie, p.id);
  return p.idPersonnage === 'lievre' && autres.length > 0 &&
    autres.every((autre) => autre.position < p.position);
}

/** Commencer une seule fois, avant les pouvoirs « avant déplacement ». */
function preparerDebut(partie) {
  const p = actif(partie);
  let suite = noter(partie, 'TOUR_DEBUT');
  const tombe = p.etat === 'tombe';
  const lievre = lievreSeulEnTete(partie);
  if (tombe) {
    suite = changerJoueur(suite, p.id, { etat: null });
    suite = noter(suite, 'RELEVE');
  }
  if (lievre && !tombe) {
    suite = noter(suite, 'SAUTE', { cause: parPouvoir('lievre') });
  }
  return { partie: suite, sautePrincipal: tombe || lievre };
}

function terminerDebut(partie, sautePrincipal) {
  return changerTour(partie, { etape: sautePrincipal ? 'fin' : 'lancer' });
}

function commencer(partie) {
  const preparation = preparerDebut(partie);
  return terminerDebut(preparation.partie, preparation.sautePrincipal);
}

function passerPouvoir(partie) {
  const preparation = preparerDebut(partie);
  return terminerDebut(noter(preparation.partie, 'POUVOIR_PASSE'), preparation.sautePrincipal);
}

function hypnotiser(partie, cible) {
  const preparation = preparerDebut(partie);
  const position = actif(preparation.partie).position;
  let suite = noter(preparation.partie, 'HYPNOSE', { cible, cause: parPouvoir('hypnotiste') });
  suite = placer(suite, cible, position);
  suite = noter(suite, 'TELEPORTATION', {
    acteur: cible, cause: parPouvoir('hypnotiste'), details: { a: position },
  });
  // La téléportation ne vaut pas déplacement, mais B.O.U.C.H.E. peut s'arrêter.
  suite = sArreter(suite, cible);
  return terminerDebut(suite, preparation.sautePrincipal);
}

function rassembler(partie) {
  const preparation = preparerDebut(partie);
  const p = actif(preparation.partie);
  let suite = noter(preparation.partie, 'RASSEMBLEMENT', { cause: parPouvoir('partyanimal') });
  // Les autres avancent ou reculent un par un; tous leurs effets sont résolus.
  for (const autre of autresEnCourse(preparation.partie, p.id)) {
    if (suite.finie) break;
    const direction = Math.sign(p.position - trouver(suite, autre.id).position);
    suite = deplacer(suite, autre.id, direction, {
      cause: parPouvoir('partyanimal'), muet: true, autoriserArrivee: false,
    });
  }
  return terminerDebut(suite, preparation.sautePrincipal);
}

function fixerCases(partie, cases) {
  const p = actif(partie);
  return changerTour(partie, {
    etape: 'deplacement',
    cases: cases + bonusDeplacement(partie, p),
  });
}

function lancer(partie, aleatoire) {
  const valeur = lancerUnDe(aleatoire);
  const lancers = partie.tour.de.lancers + 1;
  const relance = lancers - 1;
  let suite = changerTour(partie, { de: { valeur, lancers } });
  suite = relance > 0
    ? noter(suite, 'DE_RELANCE', {
      cause: parPouvoir('magicien'), details: { valeur, relance, maximum: RELANCES_MAX },
    })
    : noter(suite, 'DE_LANCE', { details: { valeur } });
  const perso = actif(partie).idPersonnage;
  return (perso === 'scientifique' || (perso === 'magicien' && relance < RELANCES_MAX))
    ? suite : fixerCases(suite, valeur);
}

function garder(partie) {
  const valeur = partie.tour.de.valeur;
  return fixerCases(noter(partie, 'DE_GARDE', { details: { valeur } }), valeur);
}

function doubler(partie) {
  const cases = partie.tour.de.valeur * 2;
  let suite = noter(partie, 'DEPLACEMENT_DOUBLE', {
    cause: parPouvoir('scientifique'), details: { cases },
  });
  suite = fixerCases(suite, cases);
  return changerTour(suite, { trebucheApres: true });
}

function echanger(partie, cible) {
  const p = actif(partie);
  const positionCible = trouver(partie, cible).position;
  // Deux placements sans effet entre eux : l'échange est simultané.
  let suite = placer(placer(partie, p.id, positionCible), cible, p.position);
  suite = noter(suite, 'ECHANGE', { cible, cause: parPouvoir('flipflop') });
  suite = sArreter(suite, cible);
  return changerTour(suite, { etape: 'fin' });
}

function avancer(partie) {
  const p = actif(partie);
  const { cases, trebucheApres, de } = partie.tour;
  const aUnBonus = cases > de.valeur && p.idPersonnage !== 'scientifique';
  let suite = deplacer(partie, p.id, cases, {
    cause: parPouvoir(p.idPersonnage), muet: !aUnBonus,
  });
  if (trebucheApres) suite = trebucher(suite, p.id, parPouvoir('scientifique'));
  return changerTour(suite, { etape: 'fin' });
}

function finirTour(partie) {
  const i = partie.joueurs.findIndex((p) => p.id === partie.idActif);
  const apres = [...partie.joueurs.slice(i + 1), ...partie.joueurs.slice(0, i + 1)];
  const suivant = apres.find(enCourse);
  exiger(!!suivant, 'La course est terminée.', 'COURSE_TERMINEE');
  return changerTour({
    ...noter(partie, 'TOUR_FIN'), idActif: suivant.id,
  }, {
    ...DEBUT_DE_TOUR,
    de: { valeur: null, lancers: 0 }, actions: [],
    numero: partie.tour.numero + 1,
  });
}

const avecCible = (type, cibles) => cibles.length ? [{ type, ciblesPossibles: cibles }] : [];

const ACTIONS_PERMISES = {
  debut: (p, cibles) => {
    if (p.idPersonnage === 'partyanimal') return [{ type: 'RASSEMBLER' }];
    if (p.idPersonnage === 'hypnotiste' && cibles.length) {
      return [...avecCible('HYPNOTISER', cibles), { type: 'PASSER_POUVOIR' }];
    }
    return [{ type: 'COMMENCER' }];
  },
  lancer: (p, cibles, de) => {
    if (de.lancers === 0) {
      return [{ type: 'LANCER' }, ...(p.idPersonnage === 'flipflop' ? avecCible('ECHANGER', cibles) : [])];
    }
    if (p.idPersonnage === 'magicien' && de.lancers <= RELANCES_MAX) {
      return [{ type: 'RELANCER', relance: de.lancers, relancesMax: RELANCES_MAX }, { type: 'GARDER' }];
    }
    if (p.idPersonnage === 'scientifique') return [{ type: 'DOUBLER' }, { type: 'GARDER' }];
    return [{ type: 'AVANCER' }]; // Étape invalide théoriquement inatteignable.
  },
  deplacement: () => [{ type: 'AVANCER' }],
  fin: () => [{ type: 'FINIR_TOUR' }],
};

export function completer(partie) {
  const p = actif(partie);
  const etape = enCourse(p) ? partie.tour.etape : 'fin';
  const cibles = autresEnCourse(partie, p.id)
    .filter((autre) => autre.position !== p.position).map((autre) => autre.id);
  const actions = !partie.finie && !partie.duel
    ? ACTIONS_PERMISES[etape](p, cibles, partie.tour.de)
    : [];
  return changerTour(partie, {
    etape,
    actions,
    pouvoirActif: actions.length > 0 && ETAPE_DU_POUVOIR[p.idPersonnage] === etape
      && actions[0].type !== 'COMMENCER',
  });
}

const conclure = (partie) => completer(proposerDuels(partie));

/** Entrée publique : vérifie les actions autorisées, sans faire confiance au client. */
export function jouerAction(partie, type, cible = undefined, { aleatoire = Math.random } = {}) {
  const action = partie.tour.actions.find((a) => a.type === type);
  const cibleCorrecte = !action?.ciblesPossibles || action.ciblesPossibles.includes(cible);
  exiger(!partie.finie && !partie.duel && !!action && cibleCorrecte,
    'Tu ne peux pas faire ça maintenant.', 'ACTION_INTERDITE');
  const actions = {
    COMMENCER: () => commencer(partie),
    PASSER_POUVOIR: () => passerPouvoir(partie),
    HYPNOTISER: () => hypnotiser(partie, cible),
    RASSEMBLER: () => rassembler(partie),
    LANCER: () => lancer(partie, aleatoire),
    RELANCER: () => lancer(partie, aleatoire),
    GARDER: () => garder(partie),
    DOUBLER: () => doubler(partie),
    ECHANGER: () => echanger(partie, cible),
    AVANCER: () => avancer(partie),
    FINIR_TOUR: () => finirTour(partie),
  };
  exiger(typeof actions[type] === 'function', 'Action inconnue.', 'ACTION_INCONNUE');
  return conclure(actions[type]());
}

export function jouerReponseDuel(partie, accepter, options = {}) {
  return completer(repondreAuDuel(partie, accepter, options));
}

export function jouerFinDuel(partie) {
  return conclure(finirDuel(partie));
}
