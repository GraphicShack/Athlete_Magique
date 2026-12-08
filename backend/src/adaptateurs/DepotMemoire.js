// Dépôt en mémoire (tests unitaires et exécution locale sans MySQL).

import { DepotParties } from '../contrats/DepotParties.js';
import { CODES_API as CODES, refuserApi as refuser } from '../services/erreurs/erreursAuthBd.js';

const TYPE_DU_FILTRE = { comptes: 'compte', invites: 'invite' };

function normaliserTypeApi(type, bot) {
  if (bot) return 'bot';
  if (type === 'account' || type === 'compte') return 'compte';
  return 'invite';
}

export class DepotMemoire extends DepotParties {
  #scores = [];
  #parties = [];

  async enregistrerPartie({ code = null, date, vitesseBots = 'normale', placesMax = null, joueurs = [] }) {
    const idPartie = this.#parties.length + 1;
    const dateFin = date ?? new Date().toISOString();
    const aUnHoteExplicite = joueurs.some((j) => j.hote === true);
    const indexHoteFallback = joueurs.findIndex((j) => !j.bot);
    const indexHote = indexHoteFallback >= 0 ? indexHoteFallback : 0;

    const participants = joueurs.map((j, index) => {
      const bot = Boolean(j.bot);
      const type = normaliserTypeApi(j.type, bot);
      const rang = j.rang ?? null;
      return {
        id: index + 1,
        pseudo: j.nom ?? 'Joueur',
        type,
        bot,
        hote: aUnHoteExplicite ? Boolean(j.hote) : index === indexHote,
        remplaceParBot: Boolean(j.replacedByBot),
        points: Number(j.total ?? 0),
        etoiles: Number(j.etoilesTotal ?? 0),
        victoires: Number(j.victoires ?? 0),
        rang,
        gagnant: Number(rang) === 1,
        userId: j.userId ?? null,
        guestSessionId: j.guestSessionId ?? null,
      };
    });

    this.#parties.push({
      id: idPartie,
      code: code ?? 'LOCAL0',
      statut: 'finished',
      raisonFin: 'completed',
      placesMax: placesMax ?? Math.min(Math.max(participants.length, 2), 4),
      vitesseBots,
      nombreCourses: 3,
      courseCourante: 3,
      creeeLe: dateFin,
      demarreeLe: dateFin,
      termineeLe: dateFin,
      joueurs: participants,
      courses: [],
    });

    // Pas de bots au tableau d'honneur.
    participants
      .filter((p) => !p.bot)
      .forEach((p) => {
        this.#scores.push({
          id: this.#scores.length + 1,
          gameId: idPartie,
          pseudo: p.pseudo,
          type: p.type,
          score: p.points,
          victoires: p.victoires,
          date: dateFin,
          userId: p.userId,
          guestSessionId: p.guestSessionId,
        });
      });

    return { gameId: idPartie, status: 'finished' };
  }

  async meilleursScores(filtre = 'tous') {
    const type = TYPE_DU_FILTRE[filtre];
    return this.#scores
      .filter((score) => !type || score.type === type)
      .sort((a, b) => b.score - a.score || (b.victoires ?? 0) - (a.victoires ?? 0) || a.id - b.id)
      .map((score) => ({ ...score }));
  }

  async enregistrerScoreInvite({ guestSessionId, gameId = null, pseudo = null }) {
    if (!guestSessionId) {
      refuser(CODES.NON_AUTHENTIFIE, 'Session invité requise pour enregistrer le score.');
    }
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
    const { userId: _userId, guestSessionId: _guestSessionId, ...publique } = cible;
    return { ...publique, vous: true };
  }

  async historiqueUtilisateur(userId, { limite = 20, decalage = 0 } = {}) {
    const uid = Number(userId);
    const limitSafe = Math.min(Math.max(Number(limite) || 20, 1), 100);
    const offsetSafe = Math.max(Number(decalage) || 0, 0);

    const correspondantes = this.#parties
      .filter((partie) => partie.joueurs.some((j) => j.userId !== null && Number(j.userId) === uid))
      .sort((a, b) => b.id - a.id);

    const tranche = correspondantes.slice(offsetSafe, offsetSafe + limitSafe).map((partie) => {
      const moi = partie.joueurs.find((j) => j.userId !== null && Number(j.userId) === uid);
      return {
        id: partie.id,
        code: partie.code,
        statut: partie.statut,
        raisonFin: partie.raisonFin,
        placesMax: partie.placesMax,
        vitesseBots: partie.vitesseBots,
        nombreCourses: partie.nombreCourses,
        courseCourante: partie.courseCourante,
        creeeLe: partie.creeeLe,
        demarreeLe: partie.demarreeLe,
        termineeLe: partie.termineeLe,
        monScore: moi?.points ?? 0,
        mesVictoires: moi?.victoires ?? 0,
        monRang: moi?.rang ?? null,
        gagnant: Boolean(moi?.gagnant),
        joueurs: partie.joueurs.map(({ userId: jUid, guestSessionId: _g, ...publicJoueur }) => ({
          ...publicJoueur,
          vous: jUid !== null && Number(jUid) === uid,
        })),
        courses: partie.courses,
      };
    });

    return { total: correspondantes.length, parties: tranche };
  }

  async detailPartieUtilisateur(userId, idPartie) {
    const gid = Number(idPartie);
    if (!Number.isInteger(gid) || gid <= 0) {
      refuser(CODES.DONNEES_INVALIDES, 'Identifiant de partie invalide.');
    }
    const { parties } = await this.historiqueUtilisateur(userId, { limite: 100, decalage: 0 });
    const trouve = parties.find((p) => p.id === gid);
    if (!trouve) {
      refuser(CODES.INTROUVABLE, 'Partie introuvable dans votre historique.');
    }
    return trouve;
  }
}
