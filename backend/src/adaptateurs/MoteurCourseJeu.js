// Adapte le moteur game-engine (personne 1) au contrat MoteurCourse.

import { MoteurJeu, RegleInvalide } from '@athlete-magique/game-engine';
import { FabriqueMoteurCourse, MoteurCourse } from '../contrats/MoteurCourse.js';
import { CODES, ErreurJeu, refuser } from '../services/erreurs/ErreurJeu.js';

export class MoteurCourseJeu extends MoteurCourse {
  #moteur;
  #partie;

  // Chaque pion est donné au moteur comme un joueur à 1 personnage.
  constructor({ numero, pions, choix }, moteur = new MoteurJeu()) {
    super();
    this.#moteur = moteur;
    const partie = moteur.creerCourse(numero, pions, choix);
    // On remet le vrai propriétaire : les points d'une course touchent ses 2 pions.
    const proprietaire = new Map(pions.map(({ id, idJoueur }) => [id, idJoueur ?? id]));
    this.#partie = {
      ...partie,
      joueurs: partie.joueurs.map((pion) => ({ ...pion, idJoueur: proprietaire.get(pion.id) })),
    };
  }

  etat() {
    const { idActif, course, rochers, joueurs, tour, duel, journal } = this.#partie;
    return structuredClone({ idActif, course, rochers, joueurs, tour, duel, journal });
  }

  attente() {
    const { finie, duel, idActif } = this.#partie;
    if (finie) return { genre: 'fin' };
    if (duel?.valeurs) return { genre: 'finDuel' };
    if (duel) return { genre: 'duel', idPion: duel.idDuelliste };
    return { genre: 'action', idPion: idActif };
  }

  jouerAction(idPion, type, cible) {
    this.#exiger('action', idPion);
    this.#changer(() => this.#moteur.jouerAction(this.#partie, type, cible));
  }

  repondreDuel(idPion, accepter) {
    this.#exiger('duel', idPion);
    this.#changer(() => this.#moteur.jouerReponseDuel(this.#partie, accepter));
  }

  terminerDuel() {
    this.#exiger('finDuel');
    this.#changer(() => this.#moteur.jouerFinDuel(this.#partie));
  }

  resultats() {
    return this.#partie.joueurs.map(({ id, idPersonnage, place, pointsCourse, etoiles }) => ({
      idPion: id,
      idPersonnage,
      place,
      pointsCourse,
      etoiles,
    }));
  }

  #exiger(genre, idPion) {
    const attente = this.attente();
    const bonPion = idPion === undefined || attente.idPion === idPion;
    if (attente.genre !== genre || !bonPion) refuser(CODES.PAS_MAINTENANT, 'Tu ne peux pas faire ça maintenant.');
  }

  // Règle refusée par le moteur : ErreurJeu pour le client.
  #changer(calculer) {
    try {
      this.#partie = calculer();
    } catch (erreur) {
      if (erreur instanceof ErreurJeu) throw erreur;
      if (erreur instanceof RegleInvalide) throw new ErreurJeu(CODES.ACTION_REFUSEE, erreur.message);
      throw erreur;
    }
  }
}

export class FabriqueMoteurJeu extends FabriqueMoteurCourse {
  #moteur;

  constructor({ tirer = Math.random } = {}) {
    super();
    this.#moteur = new MoteurJeu({ aleatoire: tirer });
  }

  creerCourse({ numero, pions, choix }) {
    return new MoteurCourseJeu({ numero, pions, choix }, this.#moteur);
  }
}
