import { Pion } from './pion.js';
import { Partie } from './partie.js';

/** Opérations internes du domaine : l'état reste composé d'objets JSON ordinaires. */
const modeliser = (partie) => Partie.depuisJSON(partie);
export const trouver = (partie, id) => modeliser(partie).trouver(id);
export const actif = (partie) => modeliser(partie).actif();
export const enCourse = (pion) => !!pion && new Pion(pion).estEnCourse();
export const autresEnCourse = (partie, id) => modeliser(partie).autresEnCourse(id);
export const voisins = (partie, id) => modeliser(partie).voisins(id);
export const ordreDepuisActif = (partie) => modeliser(partie).ordreDepuisActif();
export const changerTour = (partie, changements) => modeliser(partie).changerTour(changements).toJSON();
export const changerJoueur = (partie, id, changements) => modeliser(partie).changerJoueur(id, changements).toJSON();
export const changerProprietaire = (partie, id, changements) =>
  modeliser(partie).changerProprietaire(id, changements).toJSON();
export const modifierPoints = (partie, id, variation) => modeliser(partie).modifierPoints(id, variation).toJSON();
export const placer = (partie, id, position) => modeliser(partie).placer(id, position).toJSON();
export const noter = (partie, type, options = {}) => modeliser(partie).noter(type, options).toJSON();
export const parPouvoir = (id) => ({ genre: 'pouvoir', id });
export const parCase = (id) => ({ genre: 'case', id });
