// Reçoit les demandes de la salle d'attente et les passe au salon.

import { CODES, refuser } from '../services/erreurs/ErreurJeu.js';
import { getSalon } from './getSalon.js';
import { validerBool, validerEntier, validerPseudo, validerTexte } from './valider.js';

export class ControleurSalon {
  #registre;
  #sessions;
  #diffuseur;
  #serviceInvite;

  constructor({ registre, sessions, diffuseur, serviceInvite = null }) {
    this.#registre = registre;
    this.#sessions = sessions;
    this.#diffuseur = diffuseur;
    this.#serviceInvite = serviceInvite;
  }

  async creer(session, { pseudo, guestSessionId, enInvite = false } = {}) {
    const utiliserCompte = !enInvite && session.identite?.type === 'compte';
    const nom = utiliserCompte ? session.identite.pseudo : validerPseudo(pseudo);
    const identite = await this.#preparerIdentite(session, nom, guestSessionId, { enInvite });
    this.#quitterSalonActuel(session);
    const salon = this.#registre.creer(nom, identite);
    this.#entrer(session, salon, salon.idHote);
  }

  async rejoindre(session, { code, pseudo, guestSessionId, enInvite = false } = {}) {
    const codeNettoye = validerTexte(code, 'Code').trim().toUpperCase();
    const salon = this.#registre.trouver(codeNettoye) ?? refuser(CODES.SALON_INTROUVABLE, `Aucune partie avec le code ${codeNettoye}.`);
    if (session.code === salon.code) {
      this.#diffuseur.envoyerTout(salon, session.idMembre); // déjà dedans : on renvoie juste tout
      return;
    }
    const utiliserCompte = !enInvite && session.identite?.type === 'compte';
    const nom = utiliserCompte ? session.identite.pseudo : validerPseudo(pseudo);
    const identite = await this.#preparerIdentite(session, nom, guestSessionId, { enInvite });
    const membre = salon.ajouterHumain(nom, identite); // refuse si plein ou déjà commencé
    this.#quitterSalonActuel(session);
    this.#entrer(session, salon, membre.id);
  }

  changerPlaces(session, { placesMax }) {
    this.#getSalon(session).changerPlaces(validerEntier(placesMax, 'Nombre de places'));
  }

  changerVitesse(session, { vitesse }) {
    this.#getSalon(session).changerVitesse(validerTexte(vitesse, 'Vitesse'));
  }

  ajouterBot(session) {
    this.#getSalon(session).ajouterBot();
  }

  retirer(session, { idJoueur }) {
    this.#getSalon(session).retirer(validerTexte(idJoueur, 'Joueur'));
  }

  changerPret(session, { pret }) {
    this.#getSalon(session).changerPret(session.idMembre, validerBool(pret, 'Prêt'));
  }

  lancer(session) {
    this.#getSalon(session).lancer();
  }

  quitter(session) {
    this.#getSalon(session).quitter(session.idMembre);
    this.#sessions.delier(session);
  }

  // Il revient (rechargement, Wi-Fi).
  reconnecter(session) {
    if (!session.estDansUnSalon) return;
    const salon = this.#registre.trouver(session.code);
    if (!salon?.membre(session.idMembre)) {
      this.#sessions.delier(session); // le salon a fermé, ou il a été enlevé pendant son absence
      return;
    }
    salon.reconnecter(session.idMembre);
    this.#diffuseur.envoyerTout(salon, session.idMembre);
  }

  deconnecter(session) {
    if (!session.estDansUnSalon) return;
    this.#registre.trouver(session.code)?.deconnecter(session.idMembre);
  }

  async #preparerIdentite(session, nom, guestSessionIdRecu, { enInvite = false } = {}) {
    if (!enInvite && session.identite?.type === 'compte') {
      return {
        type: 'compte',
        userId: session.identite.userId,
        guestSessionId: null,
      };
    }

    const guestId = guestSessionIdRecu ?? session.identite?.guestSessionId ?? null;
    if (this.#serviceInvite) {
      const creee = await this.#serviceInvite.creerOuMajSession({
        guestSessionId: guestId,
        pseudo: nom,
      });
      if (!enInvite) {
        session.identite = {
          type: 'invite',
          userId: null,
          guestSessionId: creee.guestSessionId,
          pseudo: creee.pseudo,
        };
      } else if (session.identite) {
        session.identite.guestSessionId = creee.guestSessionId;
      }
      return {
        type: 'invite',
        userId: null,
        guestSessionId: creee.guestSessionId,
      };
    }

    return {
      type: 'invite',
      userId: null,
      guestSessionId: guestId,
    };
  }

  #getSalon(session) {
    return getSalon(this.#registre, session);
  }

  #entrer(session, salon, idMembre) {
    this.#sessions.lier(session, salon.code, idMembre);
    this.#diffuseur.envoyerTout(salon, idMembre);
  }

  #quitterSalonActuel(session) {
    if (!session.estDansUnSalon) return;
    this.#registre.trouver(session.code)?.quitter(session.idMembre);
    this.#sessions.delier(session);
  }
}
