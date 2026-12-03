// Trouve le salon d'une session, sinon refuse.

import { CODES, refuser } from '../services/erreurs/ErreurJeu.js';

export function getSalon(registre, session) {
  const salon = session.estDansUnSalon ? registre.trouver(session.code) : undefined;
  return salon ?? refuser(CODES.AUCUN_SALON, "Tu n'es dans aucun salon.");
}
