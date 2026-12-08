// Retrouve le joueur derrière une connexion, même après un rechargement (jeton + identité compte/invité).

import { randomUUID } from 'node:crypto';

class Session {
  constructor(jeton) {
    this.jeton = jeton;
    this.socket = null; // la connexion en cours (null si déconnecté)
    this.code = null; // le salon où il est (null si aucun)
    this.idMembre = null; // qui il est dans ce salon
    this.identite = null; // { type: 'compte' | 'invite', userId, guestSessionId, pseudo }
  }

  get estDansUnSalon() {
    return this.code !== null;
  }
}

export class Sessions {
  #parJeton = new Map(); // jeton → Session
  #parMembre = new Map(); // « code:idMembre » → Session

  // Session du jeton reçu, ou une nouvelle.
  ouvrir(socket, jetonRecu, identite = null) {
    const connue = typeof jetonRecu === 'string' ? this.#parJeton.get(jetonRecu) : undefined;
    const session = connue ?? new Session(randomUUID());
    this.#parJeton.set(session.jeton, session);
    session.socket = socket; // si un vieil onglet avait la même session, c'est le nouveau qui l'a
    if (identite) session.identite = identite;
    return session;
  }

  estActive(session, socket) {
    return session.socket === socket;
  }

  deconnecter(session) {
    session.socket = null;
  }

  lier(session, code, idMembre) {
    this.delier(session);
    session.code = code;
    session.idMembre = idMembre;
    this.#parMembre.set(Sessions.#cle(code, idMembre), session);
  }

  delier(session) {
    if (session.estDansUnSalon) this.#parMembre.delete(Sessions.#cle(session.code, session.idMembre));
    session.code = null;
    session.idMembre = null;
  }

  trouver(code, idMembre) {
    return this.#parMembre.get(Sessions.#cle(code, idMembre));
  }

  static #cle(code, idMembre) {
    return `${code}:${idMembre}`;
  }
}
