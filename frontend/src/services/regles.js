// Responsabilité : donne les chiffres des règles (points, piste) aux composants.

import POINTAGE from '@/data/regles/pointage.js';
import { NOMBRE_CASES, CASES_ETOILE } from '@/data/regles/piste.js';

// les points de chaque course
export function obtenirPointage() {
  return POINTAGE;
}

// la piste, nombreCases pis casesEtoile
export function obtenirPiste() {
  return { nombreCases: NOMBRE_CASES, casesEtoile: CASES_ETOILE };
}
