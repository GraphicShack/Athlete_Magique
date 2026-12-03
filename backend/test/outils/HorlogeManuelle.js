// Fausse horloge : le temps avance seulement avec avancer().

export class HorlogeManuelle {
  #maintenant = 0;
  #taches = []; // [{ quand, action, annulee }]

  plusTard(delai, action) {
    const tache = { quand: this.#maintenant + delai, action, annulee: false };
    this.#taches.push(tache);
    return () => {
      tache.annulee = true;
    };
  }

  // Fait dans l'ordre tout ce qui arrive pendant « duree » ms.
  avancer(duree) {
    const fin = this.#maintenant + duree;
    for (let tache = this.#prochaine(fin); tache; tache = this.#prochaine(fin)) {
      this.#maintenant = tache.quand;
      this.#taches = this.#taches.filter((autre) => autre !== tache);
      tache.action();
    }
    this.#maintenant = fin;
  }

  avancerJusquAuCalme(limite = 10 * 60 * 1000) {
    const fin = this.#maintenant + limite;
    while (this.enAttente && this.#maintenant < fin) {
      const prochaine = this.#prochaine(fin);
      if (!prochaine) break;
      this.avancer(prochaine.quand - this.#maintenant);
    }
  }

  get maintenant() {
    return this.#maintenant;
  }

  get enAttente() {
    return this.#taches.some(({ annulee }) => !annulee);
  }

  #prochaine(fin) {
    return this.#taches
      .filter(({ annulee, quand }) => !annulee && quand <= fin)
      .sort((a, b) => a.quand - b.quand)[0];
  }
}
