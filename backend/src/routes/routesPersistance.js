// Routeur Express autonome regroupant les routes Auth, Invité, Tableau d'honneur complet et Historique (Personne 4).

import express, { Router } from 'express';
import { creerMiddlewareAuth } from '../middlewares/authMiddleware.js';
import { statutHttpErreur } from '../services/erreurs/erreursAuthBd.js';
import { creerRoutesAuth } from './routesAuth.js';
import { creerRoutesHistorique } from './routesHistorique.js';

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

export function classerScoresAvecActeur(scores, acteur = null) {
  return scores.map((score) => {
    const { userId: _userId, guestSessionId: _guestSessionId, ...publique } = score;
    return {
      ...publique,
      rang: 1 + scores.filter((autre) => autre.score > score.score).length,
      vous: estActeurScore(score, acteur),
    };
  });
}

export function creerRoutesHonneurComplet(depot, { middlewareAuth = null } = {}) {
  const routes = Router();
  const identifier = middlewareAuth ? [middlewareAuth.identifierActeur] : [];

  routes.get('/honneur', ...identifier, async (requete, reponse, suivant) => {
    try {
      const filtre = FILTRES.includes(requete.query.filtre) ? requete.query.filtre : 'tous';
      const scores = await depot.meilleursScores(filtre);
      reponse.json(classerScoresAvecActeur(scores, requete.acteur ?? null));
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

export function creerMiddlewareCorsPersistance(originesPermises = true) {
  return (requete, reponse, suivant) => {
    const origine = requete.headers.origin;
    if (origine && (originesPermises === true || originesPermises.includes(origine))) {
      reponse.setHeader('Access-Control-Allow-Origin', origine);
      reponse.setHeader('Vary', 'Origin');
      reponse.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      reponse.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Guest-Session');
    }
    if (requete.method === 'OPTIONS') {
      reponse.status(204).end();
      return;
    }
    suivant();
  };
}

export function gestionnaireErreursApi(erreur, _requete, reponse, _suivant) {
  const statut = statutHttpErreur(erreur);
  if (statut >= 500) {
    console.error('[api] Erreur serveur :', erreur);
  }
  if (erreur?.type === 'entity.parse.failed') {
    reponse.status(400).json({ erreur: { code: 'DONNEES_INVALIDES', message: 'Corps JSON invalide.' } });
    return;
  }
  const code = erreur?.code ?? 'ERREUR_INTERNE';
  const message = statut >= 500 ? 'Erreur interne du serveur.' : (erreur?.message ?? 'Requête invalide.');
  reponse.status(statut).json({ erreur: { code, message } });
}

/**
 * Routeur prêt à être monté sur `/api` dans Express lorsque l'équipe valide le branchement complet.
 */
export function creerRouteurPersistance({ depot, serviceAuth, serviceInvite, typeBd = 'mysql' }) {
  const routeur = Router();
  const middlewareAuth = creerMiddlewareAuth({ serviceAuth, serviceInvite });

  routeur.use(express.json());
  routeur.get('/sante', (_requete, reponse) => {
    reponse.json({ ok: true, bd: typeBd });
  });
  routeur.use(creerRoutesAuth({ serviceAuth, serviceInvite, middlewareAuth }));
  routeur.use(creerRoutesHonneurComplet(depot, { middlewareAuth }));
  routeur.use(creerRoutesHistorique(depot, { middlewareAuth }));
  routeur.use(gestionnaireErreursApi);

  return routeur;
}
