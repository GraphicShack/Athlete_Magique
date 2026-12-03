// Responsabilité : les chiffres des règles (piste, points) dont le moteur temporaire a besoin.
// COPIE TEMPORAIRE de frontend/src/data/regles : sera remplacée par le vrai moteur (game-engine, personne 1).

const NOMBRE_CASES = 30;
const CASES_ETOILE = [10, 20];

const POINTAGE = [
  { course: 1, premiere: 3, deuxieme: 1 },
  { course: 2, premiere: 4, deuxieme: 2 },
  { course: 3, premiere: 5, deuxieme: 3 },
];

export const obtenirPointage = () => POINTAGE;
export const obtenirPiste = () => ({ nombreCases: NOMBRE_CASES, casesEtoile: CASES_ETOILE });
