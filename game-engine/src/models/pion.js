import { NOMBRE_CASES } from '../rules/constantes.js';

/** Un pion représente un personnage; idJoueur identifie son propriétaire. */
export class Pion {
  constructor(donnees) {
    this.donnees = donnees;
  }

  get id() { return this.donnees.id; }
  get idJoueur() { return this.donnees.idJoueur; }
  get position() { return this.donnees.position; }

  estEnCourse() {
    return this.donnees.etat !== 'elimine' && this.position <= NOMBRE_CASES;
  }

  avec(changements) {
    return new Pion({ ...this.donnees, ...changements });
  }

  toJSON() { return this.donnees; }
}
