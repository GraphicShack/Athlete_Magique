// Une étape de la partie ; refuse toutes les demandes par défaut.

import { aImplementer } from '../../../contrats/aImplementer.js';
import { CODES, refuser } from '../../erreurs/ErreurJeu.js';

export class Phase {
  constructor(partie) {
    this.partie = partie;
  }

  // 'selection', 'course' ou 'fin'
  get statut() {
    return aImplementer(this, 'statut');
  }

  entrer() {}

  signaler() {}

  // Bots, pauses, suite.
  planifierSuite() {}

  choisirPersonnage() {
    Phase.#pasMaintenant();
  }

  jouerAction() {
    Phase.#pasMaintenant();
  }

  repondreDuel() {
    Phase.#pasMaintenant();
  }

  courseSuivante() {
    Phase.#pasMaintenant();
  }

  vueSelection() {
    return null;
  }

  vueCourse() {
    return null;
  }

  resultatCourse() {
    return null;
  }

  static #pasMaintenant() {
    refuser(CODES.PAS_MAINTENANT, 'Tu ne peux pas faire ça maintenant.');
  }
}
