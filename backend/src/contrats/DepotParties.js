// Contrat de la base de données (personne 4).

import { aImplementer, interdireInstance } from './aImplementer.js';

export class DepotParties {
  constructor() {
    interdireInstance(this, DepotParties);
  }

  // partie : { code, date, joueurs: [{ nom, type, bot, total, victoires, rang }] }
  async enregistrerPartie(partie) {
    aImplementer(this, 'enregistrerPartie');
  }

  // Renvoie [{ id, pseudo, type, score, date }], du meilleur au moins bon.
  async meilleursScores(filtre) {
    aImplementer(this, 'meilleursScores');
  }
}
