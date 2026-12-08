/** API publique orientée objet du moteur Athlète Magique. */
export { MoteurJeu } from './engine/moteur-jeu.js';
export { RegleInvalide } from './utils/erreurs.js';

/** Données statiques utiles au serveur et au client, sans accès aux règles internes. */
export { PERSONNAGES } from './characters/personnages.js';
export {
  NOMBRE_CASES, CASE_ARRIVEE, CASES_ETOILE, NOMBRE_ROCHERS,
  NOMBRE_COURSES, RELANCES_MAX, POINTAGE,
} from './rules/constantes.js';
