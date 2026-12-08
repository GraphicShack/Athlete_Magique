// Une partie de 3 courses : délègue chaque demande à l'étape en cours (patron État).

import { Classement } from './Classement.js';
import { creerPions } from './Pion.js';
import { PhaseSelection } from './phases/PhaseSelection.js';
import { Minuterie } from '../temps/Minuterie.js';
import { CODES, refuser } from '../erreurs/ErreurJeu.js';

export class Partie {
  #membres;
  #phase = null;
  #minuterie;
  #pauseBots;
  #arretee = false;
  #terminee = false;

  constructor({ membres, fabriqueMoteur, strategieBot, horloge, pauseBots, observateur, tirer = Math.random }) {
    this.#membres = membres;
    this.#minuterie = new Minuterie(horloge);
    this.#pauseBots = pauseBots;
    this.fabriqueMoteur = fabriqueMoteur;
    this.strategieBot = strategieBot;
    this.observateur = observateur;
    this.tirer = tirer;
    this.pions = creerPions(membres);
    this.classement = new Classement(
      membres.map(({ id }) => id),
      { tirer }
    );
  }

  get statut() {
    return this.#phase.statut;
  }

  get estTerminee() {
    return this.#terminee;
  }

  // Personne n'a de points : 1er ordre de choix au hasard.
  demarrer() {
    this.changerPhase(new PhaseSelection(this, { numeroCourse: 1, ordreMembres: this.classement.ordrePoints() }));
  }

  choisirPersonnage(idMembre, idPersonnage) {
    this.#executer((phase) => phase.choisirPersonnage(idMembre, idPersonnage));
  }

  jouerAction(idMembre, type, cible) {
    this.#executer((phase) => phase.jouerAction(idMembre, type, cible));
  }

  repondreDuel(idMembre, accepter) {
    this.#executer((phase) => phase.repondreDuel(idMembre, accepter));
  }

  courseSuivante() {
    this.#executer((phase) => phase.courseSuivante());
  }

  // Quelqu'un s'est (re)connecté : on replanifie.
  controleChange() {
    if (this.#arretee) return;
    this.#minuterie.annuler(); // ex. : le bot allait jouer pour lui, mais il est revenu
    this.#phase.planifierSuite();
  }

  arreter() {
    this.#arretee = true;
    this.#minuterie.annuler();
  }

  vueSelection(idMembre) {
    return this.#phase.vueSelection(idMembre);
  }

  vueCourse(idMembre) {
    return this.#phase.vueCourse(idMembre);
  }

  resultatCourse() {
    return this.#phase.resultatCourse();
  }

  changerPhase(phase) {
    this.#minuterie.annuler();
    this.#phase = phase;
    phase.entrer();
    phase.signaler(); // les données de la nouvelle page d'abord…
    this.observateur.statutChange(); // …puis le statut, qui fait changer de page
    phase.planifierSuite();
  }

  planifier(delai, action) {
    this.#minuterie.planifier(delai, () => this.#executer(action));
  }

  pauseBots() {
    return this.#pauseBots();
  }

  pion(idPion) {
    return this.pions.find(({ id }) => id === idPion);
  }

  pionsDe(idMembre) {
    return this.pions.filter((pion) => pion.idMembre === idMembre);
  }

  // Bot, ou humain déconnecté.
  estAuto(idPion) {
    return this.#membre(this.pion(idPion).idMembre).estAuto;
  }

  verifierTour(idPion, idMembre, message) {
    if (idPion === null || this.pion(idPion)?.idMembre !== idMembre) refuser(CODES.PAS_TON_TOUR, message);
  }

  // Mon pion qui doit agir, sinon mon 1er pion (à 2 joueurs, j'en ai 2).
  getIdMoi(idMembre, idPrioritaire) {
    const mesPions = this.pionsDe(idMembre).map(({ id }) => id);
    return mesPions.includes(idPrioritaire) ? idPrioritaire : (mesPions[0] ?? null);
  }

  vuePion({ id, idMembre, nom, numero }) {
    const membre = this.#membre(idMembre);
    return { id, idJoueur: idMembre, numero, nom, bot: membre.bot, deconnecte: membre.deconnecte };
  }

  // Classement final, pour le tableau d'honneur et l'historique.
  annoncerFin() {
    this.#terminee = true;
    const joueurs = this.classement.ordreRang().map((idMembre) => {
      const membre = this.#membre(idMembre);
      return {
        idMembre: membre.id,
        nom: membre.nom,
        hote: Boolean(membre.hote),
        type: membre.bot ? 'bot' : (membre.type ?? 'invite'),
        bot: membre.bot,
        userId: membre.userId ?? null,
        guestSessionId: membre.guestSessionId ?? null,
        replacedByBot: Boolean(membre.aAbandonne),
        total: this.classement.pointsDe(idMembre),
        victoires: this.classement.victoiresDe(idMembre),
        etoilesTotal: this.classement.etoilesDe(idMembre),
        rang: this.classement.rangDe(idMembre),
      };
    });
    this.observateur.resultatFinal({ joueurs });
  }

  retourSalon() {
    this.arreter();
    this.observateur.retourAuSalon();
  }

  // Si l'étape a changé, changerPhase a déjà tout envoyé.
  #executer(action) {
    if (this.#arretee) refuser(CODES.PAS_MAINTENANT, "La partie n'est plus en cours.");
    const phase = this.#phase;
    action(phase);
    if (this.#phase === phase && !this.#arretee) {
      phase.signaler();
      phase.planifierSuite();
    }
  }

  #membre(idMembre) {
    return this.#membres.find(({ id }) => id === idMembre);
  }
}
