// Contrat des bots (personne 4) : le serveur décide quand, la stratégie décide quoi.

import { aImplementer, interdireInstance } from './aImplementer.js';

export class StrategieBot {
  constructor() {
    interdireInstance(this, StrategieBot);
  }

  // Renvoie un id parmi personnagesLibres.
  choisirPersonnage({ idPion, personnagesLibres }) {
    aImplementer(this, 'choisirPersonnage');
  }

  // Renvoie une action permise : { type, cible }.
  choisirAction(etatCourse, idPion) {
    aImplementer(this, 'choisirAction');
  }

  // true = déclarer le duel.
  repondreDuel(etatCourse, idPion) {
    aImplementer(this, 'repondreDuel');
  }
}
