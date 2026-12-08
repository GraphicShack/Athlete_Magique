import { CalculateurClassement } from '../engine/calculateur-classement.js';

/** Compatibilité des anciennes fonctions de classement. */
const calculateur = new CalculateurClassement();
export const regrouperJoueurs = (partie) => calculateur.regrouperJoueurs(partie);
export const resultatCourse = (partie, options = {}) => calculateur.resultatCourse(partie, options);
export const classementFinal = (partie) => calculateur.classementFinal(partie);
export const joueursPourCourseSuivante = (partie) => calculateur.joueursPourCourseSuivante(partie);
