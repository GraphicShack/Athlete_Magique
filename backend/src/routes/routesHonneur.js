// GET /api/honneur et POST /api/honneur/invite : le tableau d'honneur.

import { Router } from 'express';

const FILTRES = ['tous', 'comptes', 'invites'];

function estActeurScore(score, acteur) {
  if (!acteur || acteur.type === 'anonymous') return false;
  if (acteur.type === 'account' && score.type === 'compte') {
    return score.userId !== null && score.userId !== undefined && Number(score.userId) === Number(acteur.userId);
  }
  if (acteur.type === 'guest' && score.type === 'invite') {
    return Boolean(score.guestSessionId && acteur.guestSessionId && score.guestSessionId === acteur.guestSessionId);
  }
  return false;
}

// Deux scores égaux ont le même rang (classement recalculé après filtrage).
export function classerScores(scores, acteur = null) {
  return scores.map((score) => {
    const { userId: _userId, guestSessionId: _guestSessionId, ...publique } = score;
    return {
      ...publique,
      rang: 1 + scores.filter((autre) => autre.score > score.score).length,
      vous: estActeurScore(score, acteur),
    };
  });
}

export function creerRoutesHonneur(depot, { middlewareAuth = null } = {}) {
  const routes = Router();
  const identifier = middlewareAuth ? [middlewareAuth.identifierActeur] : [];

  routes.get('/honneur', ...identifier, async (requete, reponse, suivant) => {
    try {
      const filtre = FILTRES.includes(requete.query.filtre) ? requete.query.filtre : 'tous';
      const scores = await depot.meilleursScores(filtre);
      reponse.json(classerScores(scores, requete.acteur ?? null));
    } catch (erreur) {
      suivant(erreur);
    }
  });

  routes.post('/honneur/invite', ...identifier, async (requete, reponse, suivant) => {
    try {
      if (requete.erreurAuth) {
        suivant(requete.erreurAuth);
        return;
      }
      const corps = requete.body ?? {};
      const guestSessionId =
        requete.acteur?.type === 'guest'
          ? requete.acteur.guestSessionId
          : (corps.guestSessionId ?? requete.headers?.['x-guest-session'] ?? null);
      const entree = await depot.enregistrerScoreInvite({
        guestSessionId,
        gameId: corps.gameId ?? null,
        pseudo: corps.pseudo ?? null,
      });
      reponse.status(201).json(entree);
    } catch (erreur) {
      suivant(erreur);
    }
  });

  return routes;
}
