import { MoteurJeu } from '../engine/moteur-jeu.js';
export {
  COURSE_VIDE, JOUEUR_AU_DEPART, tirerRochers, validerRochers,
} from '../factories/fabrique-course.js';

export function nouvelleCourse(numero, joueurs, choix, idMoi = null, options = {}) {
  return new MoteurJeu().creerCourse(numero, joueurs, choix, idMoi, options);
}
