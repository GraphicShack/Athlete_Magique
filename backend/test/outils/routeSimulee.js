// Récupère la fonction de la route sans ouvrir de port ni exécuter les middlewares.
import { Router } from 'express';
import assert from 'node:assert/strict';

export function isolerRoute(t, creerRoutes, depot, methode, chemin) {
  const inscription = t.mock.method(Router.prototype, methode, () => {});
  try {
    creerRoutes(depot, { middlewareAuth: { identifierActeur: assert.fail, exigerCompte: assert.fail } });
    const appel = inscription.mock.calls.find(({ arguments: args }) => args[0] === chemin);
    assert.ok(appel, 'Route introuvable : ' + chemin);
    return appel.arguments.at(-1);
  } finally {
    inscription.mock.restore();
  }
}
