/** API publique du moteur Athlète Magique */
export {
  NOMBRE_CASES, CASE_ARRIVEE, CASES_ETOILE, NOMBRE_COURSES,
  POINTAGE, RELANCES_MAX, DEBUT_DE_TOUR,
} from './rules/constantes.js';
export { PERSONNAGES, personnageValide } from './characters/personnages.js';
export { lancerUnDe, melanger } from './utils/aleatoire.js';
export { RegleInvalide } from './utils/erreurs.js';
export {
  actif, trouver, enCourse, autresEnCourse, voisins, ordreDepuisActif,
  changerTour, changerJoueur, placer, noter, parPouvoir, parCase,
} from './models/etat.js';
export {
  nombreDePersonnages, duDernierAuPremier, ordreDeSelection,
  nouvelleSelection, choisirPersonnage, choisir,
} from './models/selection.js';
export { tirerRochers, nouvelleCourse } from './models/course.js';
export { jouerAction, jouerReponseDuel, jouerFinDuel, completer } from './rules/tour.js';
export { resultatCourse, classementFinal, joueursPourCourseSuivante } from './rules/classement.js';
