/** Valeurs du règlement du TP INF1011, octobre 2026. */
export const NOMBRE_CASES = 30;
export const CASE_ARRIVEE = 31;
export const CASES_ETOILE = Object.freeze([10, 20]);
export const NOMBRE_ROCHERS = 3;
export const NOMBRE_COURSES = 3;
export const RELANCES_MAX = 2;
export const POINTAGE = Object.freeze({
  1: Object.freeze({ premiere: 3, deuxieme: 1 }),
  2: Object.freeze({ premiere: 4, deuxieme: 2 }),
  3: Object.freeze({ premiere: 5, deuxieme: 3 }),
});
export const DEBUT_DE_TOUR = Object.freeze({
  etape: 'debut',
  de: Object.freeze({ valeur: null, lancers: 0 }),
  cases: null,
  trebucheApres: false,
  actions: Object.freeze([]),
  pouvoirActif: false,
});
