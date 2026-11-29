// Envoie le classement final de chaque partie à la base de données.

import { ObservateurSalon } from './ObservateurSalon.js';

export class EnregistreurParties extends ObservateurSalon {
  #depot;

  constructor(depot) {
    super();
    this.#depot = depot;
  }

  partieTerminee(salon, partie) {
    this.#depot.enregistrerPartie(partie).catch((erreur) => {
      console.error(`[enregistrement] La partie du salon ${salon.code} n'a pas pu être enregistrée :`, erreur);
    });
  }
}
