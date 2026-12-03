// Routes REST d'authentification (/api/comptes, /api/connexion, /api/profil, /api/deconnexion, /api/invites/session).

import { Router } from 'express';
import { ControleurAuth } from '../controllers/ControleurAuth.js';

export function creerRoutesAuth({ serviceAuth, serviceInvite, middlewareAuth }) {
  const routes = Router();
  const controleur = new ControleurAuth({ serviceAuth, serviceInvite });

  routes.post('/comptes', controleur.inscrire);
  routes.post('/connexion', controleur.connecter);
  routes.get('/profil', middlewareAuth.identifierActeur, controleur.profil);
  routes.post('/deconnexion', controleur.deconnecter);
  routes.post('/invites/session', controleur.sessionInvite);

  return routes;
}
