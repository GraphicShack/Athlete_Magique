// Reçoit les demandes pendant la partie et les passe au salon.

import { getSalon } from './getSalon.js';
import { validerBool, validerCible, validerTexte } from './valider.js';

export class ControleurPartie {
  #registre;

  constructor({ registre }) {
    this.#registre = registre;
  }

  choisirPersonnage(session, { idPersonnage }) {
    this.#getSalon(session).choisirPersonnage(session.idMembre, validerTexte(idPersonnage, 'Personnage'));
  }

  jouerAction(session, { type, cible }) {
    this.#getSalon(session).jouerAction(session.idMembre, validerTexte(type, 'Action'), validerCible(cible));
  }

  repondreDuel(session, { accepter }) {
    this.#getSalon(session).repondreDuel(session.idMembre, validerBool(accepter, 'Réponse'));
  }

  courseSuivante(session) {
    this.#getSalon(session).courseSuivante();
  }

  annuler(session) {
    this.#getSalon(session).annulerPartie(session.idMembre);
  }

  #getSalon(session) {
    return getSalon(this.#registre, session);
  }
}
