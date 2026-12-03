// Routes REST de l'historique des parties (/api/historique, /api/historique/:idPartie).

import { Router } from 'express';

export function creerRoutesHistorique(depot, { middlewareAuth }) {
  const routes = Router();

  routes.get(
    '/historique',
    middlewareAuth.identifierActeur,
    middlewareAuth.exigerCompte,
    async (requete, reponse, suivant) => {
      try {
        const limite = requete.query.limite ? Number(requete.query.limite) : 20;
        const decalage = requete.query.decalage ? Number(requete.query.decalage) : 0;
        const resultat = await depot.historiqueUtilisateur(requete.acteur.userId, { limite, decalage });
        reponse.json(resultat);
      } catch (erreur) {
        suivant(erreur);
      }
    }
  );

  routes.get(
    '/historique/:idPartie',
    middlewareAuth.identifierActeur,
    middlewareAuth.exigerCompte,
    async (requete, reponse, suivant) => {
      try {
        const detail = await depot.detailPartieUtilisateur(requete.acteur.userId, requete.params.idPartie);
        reponse.json(detail);
      } catch (erreur) {
        suivant(erreur);
      }
    }
  );

  return routes;
}
