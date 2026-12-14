import { CASES_ETOILE, NOMBRE_COURSES } from '../rules/constantes.js';
import { duDernierAuPremier, nombreDePersonnages, validerIdentifiants } from '../models/selection.js';
import { Tour } from '../models/tour.js';
import { melanger } from '../utils/aleatoire.js';
import { exiger } from '../utils/erreurs.js';
import { personnageValide } from '../characters/personnages.js';
import { noter } from '../models/etat.js';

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

/** Fabrique les pions et la course, sans connaître les règles de tour. */
export class FabriqueCourse {
  creer(numero, joueurs, choix, idMoi = null, {
    aleatoire = Math.random, rochers: rochersFournis = null,
  } = {}) {
    exiger(Number.isInteger(numero) && numero >= 1 && numero <= NOMBRE_COURSES,
      'Numéro de course invalide.', 'COURSE_INVALIDE');
    const nombre = nombreDePersonnages(joueurs);
    validerIdentifiants(joueurs);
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
          ...j, ...JOUEUR_AU_DEPART,
          id: attendus === 1 ? j.id : `${j.id}:${manche + 1}`,
          idJoueur: j.id, numeroPion: manche + 1, idPersonnage,
          points: j.points ?? 0, victoires: j.victoires ?? 0,
        });
      }
    }
    const rochers = rochersFournis ?? tirerRochers(aleatoire);
    validerRochers(rochers);
    const partie = {
      arrivees: [], bouges: [], duel: null, duelsEnAttente: [], nombreDuels: 0,
      finie: false, journal: [], idMoi, idActif: pions[0].id,
      course: { numero, nombreCourses: NOMBRE_COURSES },
      rochers: [...rochers], joueurs: pions, tour: Tour.initial().toJSON(),
    };
    return noter(partie, 'COURSE_DEBUT', { acteur: null, details: { numero } });
  }
}
