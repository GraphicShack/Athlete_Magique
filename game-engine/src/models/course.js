import { CASES_ETOILE, DEBUT_DE_TOUR, NOMBRE_COURSES } from '../rules/constantes.js';
import { duDernierAuPremier, nombreDePersonnages } from './selection.js';
import { melanger } from '../utils/aleatoire.js';
import { exiger } from '../utils/erreurs.js';
import { personnageValide } from '../characters/personnages.js';
import { noter } from './etat.js';
import { completer } from '../rules/tour.js';

const ROCHERS_POSSIBLES = Object.freeze(Array.from({ length: 21 }, (_, i) => i + 5)
  .filter((n) => !CASES_ETOILE.includes(n)));

export function tirerRochers(aleatoire = Math.random) {
  return melanger(ROCHERS_POSSIBLES, aleatoire).slice(0, 3).sort((a, b) => a - b);
}

export function validerRochers(rochers) {
  exiger(Array.isArray(rochers) && rochers.length === 3 &&
    new Set(rochers).size === 3 && rochers.every((n) => ROCHERS_POSSIBLES.includes(n)),
  'Les rochers doivent occuper trois cases différentes entre 5 et 25 (sauf 10 et 20).', 'ROCHERS_INVALIDES');
}

export const COURSE_VIDE = Object.freeze({
  arrivees: [], bouges: [], duel: null, duelsEnAttente: [],
  nombreDuels: 0, finie: false, journal: [],
});

export const JOUEUR_AU_DEPART = Object.freeze({
  position: 0, teleportations: 0, etat: null,
  etoiles: 0, place: null, pointsCourse: 0,
});

/**
 * joueurs : propriétaires {id, nom, numero, bot, points, victoires}.
 * choix : [{idJoueur, idPersonnage}], 1 chacun (3/4 joueurs), 2 chacun (2 joueurs).
 * Un pion a son propre id; idJoueur est conservé pour l'autorisation serveur.
 */
export function nouvelleCourse(numero, joueurs, choix, idMoi = null, {
  aleatoire = Math.random, rochers: rochersFournis = null,
} = {}) {
  exiger(Number.isInteger(numero) && numero >= 1 && numero <= NOMBRE_COURSES,
    'Numéro de course invalide.', 'COURSE_INVALIDE');
  const nombre = nombreDePersonnages(joueurs);
  exiger(Array.isArray(choix) && choix.length === nombre &&
    new Set(choix.map((c) => c.idPersonnage)).size === nombre &&
    choix.every((c) => personnageValide(c.idPersonnage)),
  'Choix de personnages incomplets, invalides ou en double.', 'CHOIX_INVALIDES');
  const attendus = joueurs.length === 2 ? 2 : 1;
  for (const j of joueurs) {
    exiger(choix.filter((c) => c.idJoueur === j.id).length === attendus,
      `Le joueur ${j.id} doit avoir ${attendus} personnage(s).`, 'CHOIX_INVALIDES');
  }
  const ordreJoueurs = duDernierAuPremier(joueurs, aleatoire);
  const pions = [];
  for (let manche = 0; manche < attendus; manche += 1) {
    for (const j of ordreJoueurs) {
      const idPersonnage = choix.filter((c) => c.idJoueur === j.id)[manche].idPersonnage;
      pions.push({
        ...j,
        ...JOUEUR_AU_DEPART,
        id: attendus === 1 ? j.id : `${j.id}:${manche + 1}`,
        idJoueur: j.id,
        numeroPion: manche + 1,
        idPersonnage,
        points: j.points ?? 0,
        victoires: j.victoires ?? 0,
      });
    }
  }
  const rochers = rochersFournis ?? tirerRochers(aleatoire);
  validerRochers(rochers);
  const partie = {
    arrivees: [], bouges: [], duel: null, duelsEnAttente: [], nombreDuels: 0,
    finie: false, journal: [],
    idMoi, idActif: pions[0].id,
    course: { numero, nombreCourses: NOMBRE_COURSES },
    rochers: [...rochers],
    joueurs: pions,
    tour: { ...DEBUT_DE_TOUR, de: { valeur: null, lancers: 0 }, actions: [], numero: 1 },
  };
  return completer(noter(partie, 'COURSE_DEBUT', { acteur: null, details: { numero } }));
}
