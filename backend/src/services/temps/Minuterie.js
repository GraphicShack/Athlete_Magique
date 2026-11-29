// Une seule tâche planifiée à la fois : en planifier une autre annule l'ancienne.

export class Minuterie {
  #horloge;
  #annulerTache = null;

  constructor(horloge) {
    this.#horloge = horloge;
  }

  planifier(delai, action) {
    this.annuler();
    this.#annulerTache = this.#horloge.plusTard(delai, () => {
      this.#annulerTache = null;
      Minuterie.#essayer(action);
    });
  }

  annuler() {
    this.#annulerTache?.();
    this.#annulerTache = null;
  }

  get enAttente() {
    return this.#annulerTache !== null;
  }

  // Une erreur ici ne doit pas faire planter le serveur.
  static #essayer(action) {
    try {
      action();
    } catch (erreur) {
      console.error('[minuterie] Une action planifiée a échoué :', erreur);
    }
  }
}
