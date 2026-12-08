import { DEBUT_DE_TOUR } from '../rules/constantes.js';

/** L'état d'un tour reste sérialisable entre deux requêtes du serveur. */
export class Tour {
  constructor(donnees) {
    this.donnees = donnees;
  }

  static initial(numero = 1) {
    return new Tour({ ...DEBUT_DE_TOUR, de: { valeur: null, lancers: 0 }, actions: [], numero });
  }

  avec(changements) {
    return new Tour({ ...this.donnees, ...changements });
  }

  suivant() {
    return this.avec({
      ...DEBUT_DE_TOUR,
      de: { valeur: null, lancers: 0 }, actions: [], numero: this.donnees.numero + 1,
    });
  }

  toJSON() { return this.donnees; }
}
