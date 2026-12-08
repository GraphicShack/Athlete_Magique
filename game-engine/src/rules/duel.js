import { RegistrePouvoirs } from '../characters/pouvoirs/registre-pouvoirs.js';
import { ResolveurDeplacement } from '../engine/resolveur-deplacement.js';
import { GestionnaireDuel } from '../engine/gestionnaire-duel.js';

/** Compatibilité des anciennes fonctions de duel. */
const pouvoirs = new RegistrePouvoirs();
const deplacement = new ResolveurDeplacement({ pouvoirs });
const gestionnaire = new GestionnaireDuel({ pouvoirs, deplacement });
export const proposerDuels = (partie) => gestionnaire.proposerDuels(partie);
export const repondreAuDuel = (partie, accepter, options = {}) =>
  gestionnaire.repondreAuDuel(partie, accepter, options);
export const finirDuel = (partie) => gestionnaire.finirDuel(partie);
