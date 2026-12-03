// TEMPORAIRE : scores en mémoire en attendant MySQL (perdus au redémarrage).

import { DepotParties } from '../contrats/DepotParties.js';

const TYPE_DU_FILTRE = { comptes: 'compte', invites: 'invite' };

export class DepotMemoire extends DepotParties {
  #scores = [];

  async enregistrerPartie({ date, joueurs }) {
    // Pas de bots au tableau d'honneur.
    joueurs
      .filter(({ bot }) => !bot)
      .forEach(({ nom, type, total }) => {
        this.#scores.push({ id: this.#scores.length + 1, pseudo: nom, type, score: total, date });
      });
  }

  async meilleursScores(filtre) {
    const type = TYPE_DU_FILTRE[filtre];
    return this.#scores
      .filter((score) => !type || score.type === type)
      .sort((a, b) => b.score - a.score)
      .map((score) => ({ ...score }));
  }
}
