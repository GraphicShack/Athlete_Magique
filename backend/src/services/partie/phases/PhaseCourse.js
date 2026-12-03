// Étape : la course (passe les demandes au moteur, fait jouer les bots).

import { Phase } from './Phase.js';
import { PhaseFinCourse } from './PhaseFinCourse.js';
import { CODES, refuser } from '../../erreurs/ErreurJeu.js';
import { NOMBRE_COURSES } from '../../regles/reglesPartie.js';
import { PAUSE_DUEL, PAUSE_FIN_COURSE } from '../../regles/cadence.js';

export class PhaseCourse extends Phase {
  #numero;
  #choix;
  #moteur = null;

  constructor(partie, { numeroCourse, choix }) {
    super(partie);
    this.#numero = numeroCourse;
    this.#choix = choix;
  }

  get statut() {
    return 'course';
  }

  entrer() {
    const { partie } = this;
    this.#moteur = partie.fabriqueMoteur.creerCourse({
      numero: this.#numero,
      nombreCourses: NOMBRE_COURSES,
      pions: partie.pions.map((pion) => ({
        ...partie.vuePion(pion),
        points: partie.classement.pointsDe(pion.idMembre),
        victoires: partie.classement.victoiresDe(pion.idMembre),
      })),
      choix: this.#choix,
    });
  }

  signaler() {
    this.partie.observateur.courseChangee();
  }

  jouerAction(idMembre, type, cible) {
    const attente = this.#moteur.attente();
    if (attente.genre !== 'action') refuser(CODES.PAS_MAINTENANT, 'Attends la fin du duel.');
    this.partie.verifierTour(attente.idPion, idMembre, "Ce n'est pas ton tour.");
    this.#moteur.jouerAction(attente.idPion, type, cible);
  }

  repondreDuel(idMembre, accepter) {
    const attente = this.#moteur.attente();
    if (attente.genre !== 'duel') refuser(CODES.PAS_MAINTENANT, "Il n'y a pas de duel à décider.");
    this.partie.verifierTour(attente.idPion, idMembre, "Ce n'est pas à toi de décider ce duel.");
    this.#moteur.repondreDuel(attente.idPion, accepter);
  }

  planifierSuite() {
    const attente = this.#moteur.attente();
    const { partie } = this;

    if (attente.genre === 'fin') {
      partie.planifier(PAUSE_FIN_COURSE, () => this.#terminer());
    } else if (attente.genre === 'finDuel') {
      partie.planifier(PAUSE_DUEL, () => this.#moteur.terminerDuel());
    } else if (partie.estAuto(attente.idPion)) {
      partie.planifier(partie.pauseBots(), () => this.#jouerBot(attente));
    }
    // Sinon : un humain, on attend son clic.
  }

  vueCourse(idMembre) {
    const etat = this.#moteur.etat();
    const quiDoitAgir = this.#moteur.attente().idPion ?? etat.idActif;
    return {
      ...etat,
      idMoi: this.partie.getIdMoi(idMembre, quiDoitAgir),
      joueurs: etat.joueurs.map((joueur) => ({ ...joueur, ...this.partie.vuePion(this.partie.pion(joueur.id)) })),
    };
  }

  #jouerBot({ genre, idPion }) {
    const { strategieBot } = this.partie;
    const etat = this.#moteur.etat();
    if (genre === 'duel') {
      this.#moteur.repondreDuel(idPion, strategieBot.repondreDuel(etat, idPion));
    } else {
      const { type, cible } = strategieBot.choisirAction(etat, idPion);
      this.#moteur.jouerAction(idPion, type, cible);
    }
  }

  #terminer() {
    const resultats = this.#moteur.resultats();
    this.partie.classement.enregistrerCourse(resultats, (idPion) => this.partie.pion(idPion).idMembre);
    this.partie.changerPhase(new PhaseFinCourse(this.partie, { numeroCourse: this.#numero, resultats }));
  }
}
