// Contrôleur REST : inscription, connexion, profil, déconnexion et session invité.

import { extraireGuestSessionId, extraireJetonBearer } from '../middlewares/authMiddleware.js';

export class ControleurAuth {
  #serviceAuth;
  #serviceInvite;

  constructor({ serviceAuth, serviceInvite }) {
    this.#serviceAuth = serviceAuth;
    this.#serviceInvite = serviceInvite;
  }

  inscrire = async (requete, reponse, suivant) => {
    try {
      const corps = requete.body ?? {};
      const resultat = await this.#serviceAuth.inscrire({
        pseudo: corps.pseudo ?? corps.username,
        courriel: corps.courriel ?? corps.email,
        motDePasse: corps.motDePasse ?? corps.password,
      });
      reponse.status(201).json(resultat);
    } catch (erreur) {
      suivant(erreur);
    }
  };

  connecter = async (requete, reponse, suivant) => {
    try {
      const corps = requete.body ?? {};
      const resultat = await this.#serviceAuth.connecter({
        courriel: corps.courriel ?? corps.email,
        motDePasse: corps.motDePasse ?? corps.password,
      });
      reponse.json(resultat);
    } catch (erreur) {
      suivant(erreur);
    }
  };

  profil = async (requete, reponse, suivant) => {
    try {
      if (requete.erreurAuth) {
        suivant(requete.erreurAuth);
        return;
      }

      if (requete.acteur?.type === 'account') {
        const utilisateur = await this.#serviceAuth.obtenirProfil(requete.acteur.userId);
        reponse.json({
          authentifie: true,
          type: 'compte',
          utilisateur,
        });
        return;
      }

      if (requete.acteur?.type === 'guest') {
        reponse.json({
          authentifie: false,
          type: 'invite',
          utilisateur: null,
          invite: {
            guestSessionId: requete.acteur.guestSessionId,
            pseudo: requete.acteur.pseudo,
            type: 'invite',
          },
        });
        return;
      }

      reponse.json({
        authentifie: false,
        type: null,
        utilisateur: null,
      });
    } catch (erreur) {
      suivant(erreur);
    }
  };

  deconnecter = async (requete, reponse, suivant) => {
    try {
      const jeton = extraireJetonBearer(requete) ?? requete.body?.jeton ?? null;
      await this.#serviceAuth.deconnecter(jeton);
      reponse.json({ ok: true, message: 'Déconnexion réussie.' });
    } catch (erreur) {
      suivant(erreur);
    }
  };

  sessionInvite = async (requete, reponse, suivant) => {
    try {
      const corps = requete.body ?? {};
      const guestSessionId = extraireGuestSessionId(requete) ?? corps.guestSessionId ?? null;
      const session = await this.#serviceInvite.creerOuMajSession({
        guestSessionId,
        pseudo: corps.pseudo,
      });
      reponse.json(session);
    } catch (erreur) {
      suivant(erreur);
    }
  };
}
