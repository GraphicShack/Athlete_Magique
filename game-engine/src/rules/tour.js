import { MoteurJeu } from '../engine/moteur-jeu.js';

/** API fonctionnelle conservée pour les appels existants du serveur. */
const moteur = new MoteurJeu();
export const completer = (partie) => moteur.completer(partie);
export const jouerAction = (partie, type, cible = undefined, options = {}) =>
  moteur.jouerAction(partie, type, cible, options);
export const jouerReponseDuel = (partie, accepter, options = {}) =>
  moteur.jouerReponseDuel(partie, accepter, options);
export const jouerFinDuel = (partie) => moteur.jouerFinDuel(partie);
