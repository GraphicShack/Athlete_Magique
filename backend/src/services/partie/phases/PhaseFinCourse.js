// Étape : résultat d'une course, puis la suite.

import { Phase } from './Phase.js';
import { PhaseSelection } from './PhaseSelection.js';
import { Selection } from '../Selection.js';
import { NOMBRE_COURSES } from '../../regles/reglesPartie.js';

export class PhaseFinCourse extends Phase {
  #numero;
  #resultats;
  #prochainOrdre = []; // les id des joueurs, pour choisir à la prochaine course
  #resultat = null;

  constructor(partie, { numeroCourse, resultats }) {
    super(partie);
    this.#numero = numeroCourse;
    this.#resultats = resultats;
  }

  get statut() {
    return 'fin';
  }

  get #derniere() {
    return this.#numero >= NOMBRE_COURSES;
  }

  entrer() {
    // Tiré maintenant, pour que ordreChoix soit l'ordre réel.
    this.#prochainOrdre = this.#derniere ? [] : this.partie.classement.ordrePoints();
    this.#resultat = this.#creerResultat();
    if (this.#derniere) this.partie.annoncerFin();
  }

  signaler() {
    this.partie.observateur.courseFinie(this.#resultat);
  }

  // Après la 3e course : retour à la salle d'attente.
  courseSuivante() {
    if (this.#derniere) {
      this.partie.retourSalon();
      return;
    }
    this.partie.changerPhase(
      new PhaseSelection(this.partie, { numeroCourse: this.#numero + 1, ordreMembres: this.#prochainOrdre })
    );
  }

  resultatCourse() {
    return this.#resultat;
  }

  #creerResultat() {
    const { classement } = this.partie;
    const joueurs = this.#resultats.map(({ idPion, idPersonnage, place, pointsCourse, etoiles }) => {
      const pion = this.partie.pion(idPion);
      return {
        ...this.partie.vuePion(pion),
        idPersonnage,
        place,
        pointsCourse,
        etoiles,
        victoires: classement.victoiresDe(pion.idMembre),
        total: classement.pointsDe(pion.idMembre),
        rang: classement.rangDe(pion.idMembre),
      };
    });
    joueurs.sort((a, b) => a.rang - b.rang || (a.place ?? 99) - (b.place ?? 99) || a.numero - b.numero);

    const ordreChoix = this.#derniere
      ? []
      : Selection.ordreDeChoix(this.#prochainOrdre, (idMembre) => this.partie.pionsDe(idMembre)).map(({ nom }) => nom);

    return { numero: this.#numero, nombreCourses: NOMBRE_COURSES, joueurs, ordreChoix };
  }
}
