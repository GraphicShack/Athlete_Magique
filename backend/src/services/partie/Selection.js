// Le choix des personnages avant une course.

import { CODES, refuser } from '../erreurs/ErreurJeu.js';
import { melanger } from '../outils/hasard.js';
import { IDS_PERSONNAGES, PERSONNAGES_EN_SURPLUS } from '../regles/reglesPartie.js';

export class Selection {
  #ordre; // les pions, dans l'ordre où ils choisissent
  #personnagesTires;
  #choix = []; // [{ idJoueur: idPion, idPersonnage }, …]

  constructor({ ordre, personnagesTires }) {
    this.#ordre = [...ordre];
    this.#personnagesTires = [...personnagesTires];
  }

  // ordreMembres : du moins bien classé au mieux classé.
  static preparer({ ordreMembres, pionsDe, tirer = Math.random }) {
    const ordre = Selection.ordreDeChoix(ordreMembres, pionsDe);
    const personnagesTires = melanger(IDS_PERSONNAGES, tirer).slice(0, ordre.length + PERSONNAGES_EN_SURPLUS);
    return new Selection({ ordre, personnagesTires });
  }

  // Aller, puis retour à 2 joueurs : A1, B1, B2, A2.
  static ordreDeChoix(ordreMembres, pionsDe) {
    const tours = pionsDe(ordreMembres[0]).length;
    const ordre = [];
    for (let rang = 0; rang < tours; rang += 1) {
      const sens = rang % 2 === 0 ? ordreMembres : [...ordreMembres].reverse();
      sens.forEach((idMembre) => ordre.push(pionsDe(idMembre)[rang]));
    }
    return ordre;
  }

  get ordre() {
    return [...this.#ordre];
  }

  get personnagesTires() {
    return [...this.#personnagesTires];
  }

  get choix() {
    return this.#choix.map((choix) => ({ ...choix }));
  }

  get idChoisit() {
    return this.#ordre.find(({ id }) => !this.#aChoisi(id))?.id ?? null;
  }

  get estTerminee() {
    return this.idChoisit === null;
  }

  get personnagesLibres() {
    return this.#personnagesTires.filter((id) => !this.#estPris(id));
  }

  choisir(idPersonnage) {
    const idPion = this.idChoisit;
    if (idPion === null) refuser(CODES.PAS_MAINTENANT, 'Tout le monde a déjà choisi.');
    if (!this.#personnagesTires.includes(idPersonnage)) {
      refuser(CODES.DONNEES_INVALIDES, "Ce personnage n'a pas été tiré.");
    }
    if (this.#estPris(idPersonnage)) refuser(CODES.PERSONNAGE_PRIS, 'Ce personnage est déjà pris.');
    this.#choix.push({ idJoueur: idPion, idPersonnage });
  }

  #aChoisi(idPion) {
    return this.#choix.some(({ idJoueur }) => idJoueur === idPion);
  }

  #estPris(idPersonnage) {
    return this.#choix.some((choix) => choix.idPersonnage === idPersonnage);
  }
}
