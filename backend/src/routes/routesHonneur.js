// GET /api/honneur : le tableau d'honneur.

import { Router } from 'express';

const FILTRES = ['tous', 'comptes', 'invites'];

// Deux scores égaux ont le même rang.
export function classerScores(scores) {
  return scores.map((score) => ({
    ...score,
    rang: 1 + scores.filter((autre) => autre.score > score.score).length,
    vous: false, // l'interface ne dit pas encore qui demande (voir frontend/README.md)
  }));
}

export function creerRoutesHonneur(depot) {
  const routes = Router();

  routes.get('/honneur', async (requete, reponse, suivant) => {
    try {
      const filtre = FILTRES.includes(requete.query.filtre) ? requete.query.filtre : 'tous';
      reponse.json(classerScores(await depot.meilleursScores(filtre)));
    } catch (erreur) {
      suivant(erreur);
    }
  });

  return routes;
}
