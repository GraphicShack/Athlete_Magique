// Dépôt en mémoire (tests unitaires sans MySQL).

import { DepotParties } from '../contrats/DepotParties.js';
import { CODES, refuser } from '../services/erreurs/ErreurJeu.js';

const TYPE_DU_FILTRE = { comptes: 'compte', invites: 'invite' };

export class DepotMemoire extends DepotParties {
  #scores = [];
  #parties = [];

  async enregistrerPartie({ code = null, date, joueurs }) {
    const idPartie = this.#parties.length + 1;
    this.#parties.push({ id: idPartie, code, date, joueurs });

    // Pas de bots au tableau d'honneur.
    joueurs
      .filter(({ bot }) => !bot)
      .forEach(({ nom, type, total, victoires = 0, userId = null, guestSessionId = null }) => {
        this.#scores.push({
          id: this.#scores.length + 1,
          gameId: idPartie,
          pseudo: nom,
          type: type === 'account' ? 'compte' : type === 'guest' ? 'invite' : type,
          score: total,
          firstPlaceCount: victoires,
          date,
          userId,
          guestSessionId,
        });
      });
  }

  async meilleursScores(filtre) {
    const type = TYPE_DU_FILTRE[filtre];
    return this.#scores
      .filter((score) => !type || score.type === type)
      .sort((a, b) => b.score - a.score)
      .map((score) => ({ ...score }));
  }

  async enregistrerScoreInvite({ guestSessionId, gameId = null, pseudo = null }) {
    if (!guestSessionId) refuser(CODES.NON_AUTHENTIFIE, 'Session invité requise.');
    const existants = this.#scores.filter(
      (score) =>
        score.type === 'invite' &&
        score.guestSessionId === guestSessionId &&
        (gameId === null || score.gameId === Number(gameId))
    );
    const cible = existants.at(-1);
    if (!cible) {
      refuser(CODES.INTROUVABLE, 'Aucune partie terminée trouvée pour cette session invité.');
    }
    if (typeof pseudo === 'string' && pseudo.trim()) {
      cible.pseudo = pseudo.trim().slice(0, 20);
    }
    return { ...cible };
  }

  async historiqueUtilisateur(userId) {
    const parties = this.#parties
      .filter((partie) => partie.joueurs.some((j) => Number(j.userId) === Number(userId)))
      .map((partie) => ({
        id: partie.id,
        roomCode: partie.code,
        status: 'finished',
        finishedAt: partie.date,
        joueurs: partie.joueurs,
      }));
    return { total: parties.length, parties };
  }

  async detailPartieUtilisateur(userId, idPartie) {
    const { parties } = await this.historiqueUtilisateur(userId);
    const trouve = parties.find((p) => p.id === Number(idPartie));
    if (!trouve) refuser(CODES.INTROUVABLE, 'Partie introuvable dans votre historique.');
    return trouve;
  }
}
