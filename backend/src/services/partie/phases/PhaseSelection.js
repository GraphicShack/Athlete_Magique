// Étape : choix des personnages.

import { Phase } from './Phase.js';
import { PhaseCourse } from './PhaseCourse.js';
import { Selection } from '../Selection.js';
import { NOMBRE_COURSES } from '../../regles/reglesPartie.js';
import { PAUSE_AVANT_COURSE } from '../../regles/cadence.js';

export class PhaseSelection extends Phase {
  #numero;
  #ordre; // du moins bien classé au mieux classé
  #selection = null;

  constructor(partie, { numeroCourse, ordreMembres }) {
    super(partie);
    this.#numero = numeroCourse;
    this.#ordre = ordreMembres;
  }

  get statut() {
    return 'selection';
  }

  entrer() {
    this.#selection = Selection.preparer({
      ordreMembres: this.#ordre,
      pionsDe: (idMembre) => this.partie.pionsDe(idMembre),
      tirer: this.partie.tirer,
    });
  }

  signaler() {
    this.partie.observateur.selectionChangee();
  }

  choisirPersonnage(idMembre, idPersonnage) {
    const idPion = this.#selection.idChoisit;
    this.partie.verifierTour(idPion, idMembre, "Ce n'est pas à toi de choisir.");
    this.#selection.choisir(idPersonnage);
  }

  planifierSuite() {
    if (this.#selection.estTerminee) {
      this.partie.planifier(PAUSE_AVANT_COURSE, () => this.#lancerCourse());
      return;
    }
    const idPion = this.#selection.idChoisit;
    if (this.partie.estAuto(idPion)) {
      this.partie.planifier(this.partie.pauseBots(), () => this.#choisirBot(idPion));
    }
  }

  vueSelection(idMembre) {
    const idChoisit = this.#selection.idChoisit;
    return {
      idMoi: this.partie.getIdMoi(idMembre, idChoisit),
      idChoisit,
      course: { numero: this.#numero, nombreCourses: NOMBRE_COURSES },
      personnagesTires: this.#selection.personnagesTires,
      joueurs: this.#selection.ordre.map((pion) => this.partie.vuePion(pion)),
      ordreChoix: this.#selection.ordre.map(({ id }) => id),
      choix: this.#selection.choix,
    };
  }

  #choisirBot(idPion) {
    const idPersonnage = this.partie.strategieBot.choisirPersonnage({
      idPion,
      personnagesLibres: this.#selection.personnagesLibres,
      choixActuels: this.#selection.choix,
      numeroCourse: this.#numero,
    });
    this.#selection.choisir(idPersonnage);
  }

  #lancerCourse() {
    this.partie.changerPhase(
      new PhaseCourse(this.partie, {
        numeroCourse: this.#numero,
        choix: this.#selection.choix,
        personnagesTires: this.#selection.personnagesTires,
      })
    );
  }
}
