import { RegistrePouvoirs } from '../characters/pouvoirs/registre-pouvoirs.js';
import { ResolveurDeplacement } from '../engine/resolveur-deplacement.js';

/** Compatibilité des anciennes fonctions de déplacement. */
const resolveur = new ResolveurDeplacement({ pouvoirs: new RegistrePouvoirs() });
export const verifierFin = (partie) => resolveur.verifierFin(partie);
export const trebucher = (partie, id, cause = null) => resolveur.trebucher(partie, id, cause);
export const sArreter = (partie, id) => resolveur.sArreter(partie, id);
export const deplacer = (partie, id, cases, options = {}) =>
  resolveur.deplacer(partie, id, cases, options);
