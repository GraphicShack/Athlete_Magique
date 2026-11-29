// Points de chaque joueur pendant la partie, et qui est devant.

import { melanger } from '../outils/hasard.js';

export class Classement {
  #scores; // idMembre → { points, victoires }
  #tirer;

  constructor(idsMembres, { tirer = Math.random } = {}) {
    this.#scores = new Map(idsMembres.map((id) => [id, { points: 0, victoires: 0 }]));
    this.#tirer = tirer;
  }

  pointsDe(idMembre) {
    return this.#scores.get(idMembre).points;
  }

  victoiresDe(idMembre) {
    return this.#scores.get(idMembre).victoires;
  }

  enregistrerCourse(resultats, proprietaireDe) {
    resultats.forEach(({ idPion, place, pointsCourse, etoiles }) => {
      const score = this.#scores.get(proprietaireDe(idPion));
      score.points += pointsCourse + etoiles;
      if (place === 1) score.victoires += 1;
    });
  }

  // Deux joueurs égaux ont le même rang.
  rangDe(idMembre) {
    const moi = this.#scores.get(idMembre);
    const meilleurs = [...this.#scores.values()].filter((autre) => Classement.#comparer(autre, moi) < 0);
    return meilleurs.length + 1;
  }

  ordreRang() {
    return [...this.#scores.keys()].sort((a, b) => Classement.#comparer(this.#scores.get(a), this.#scores.get(b)));
  }

  // Moins de points en premier ; égalité au hasard.
  ordrePoints() {
    return melanger([...this.#scores.keys()], this.#tirer).sort((a, b) => this.pointsDe(a) - this.pointsDe(b));
  }

  static #comparer(a, b) {
    return b.points - a.points || b.victoires - a.victoires;
  }
}
