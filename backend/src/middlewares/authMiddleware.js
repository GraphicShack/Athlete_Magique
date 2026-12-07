// Middleware Express d'authentification : distingue compte (JWT), invité (guestSessionId) et anonyme.

import { CODES_API as CODES, refuserApi as refuser } from '../services/erreurs/erreursAuthBd.js';
import { nettoyerIdSessionInvite } from '../services/auth/ServiceInvite.js';

export function extraireJetonBearer(requete) {
  const entete = requete.headers?.authorization;
  if (typeof entete !== 'string') return null;
  const correspondance = /^Bearer\s+(.+)$/i.exec(entete.trim());
  return correspondance ? correspondance[1].trim() : null;
}

export function extraireGuestSessionId(requete) {
  const brut =
    requete.headers?.['x-guest-session'] ??
    requete.query?.guestSessionId ??
    requete.body?.guestSessionId ??
    null;
  return nettoyerIdSessionInvite(brut);
}

export function creerMiddlewareAuth({ serviceAuth = null, serviceInvite = null } = {}) {
  async function identifierActeur(requete, _reponse, suivant) {
    try {
      requete.acteur = { type: 'anonymous', apiType: null, userId: null, guestSessionId: null, pseudo: null };
      requete.erreurAuth = null;

      const jwt = extraireJetonBearer(requete);
      if (jwt) {
        if (!serviceAuth) {
          requete.erreurAuth = new Error('Authentification par compte non configurée.');
          suivant();
          return;
        }
        try {
          const acteurCompte = await serviceAuth.verifierJeton(jwt);
          requete.acteur = { ...acteurCompte, jeton: jwt };
        } catch (erreur) {
          requete.erreurAuth = erreur;
        }
        suivant();
        return;
      }

      const guestSessionId = extraireGuestSessionId(requete);
      if (guestSessionId) {
        const sessionInvite = serviceInvite ? await serviceInvite.trouverSession(guestSessionId) : null;
        requete.acteur = sessionInvite ?? {
          type: 'guest',
          apiType: 'invite',
          userId: null,
          guestSessionId,
          pseudo: 'Invité',
        };
      }

      suivant();
    } catch (erreur) {
      suivant(erreur);
    }
  }

  function exigerCompte(requete, _reponse, suivant) {
    if (requete.erreurAuth) {
      suivant(requete.erreurAuth);
      return;
    }
    if (requete.acteur?.type !== 'account') {
      suivant(new Error('Connexion requise.'));
      return;
    }
    suivant();
  }

  // Version ErreurJeu pour retourner 401 proprement.
  function exigerCompteStrict(requete, _reponse, suivant) {
    if (requete.erreurAuth) {
      suivant(requete.erreurAuth);
      return;
    }
    if (requete.acteur?.type !== 'account') {
      try {
        refuser(CODES.NON_AUTHENTIFIE, 'Connexion avec un compte requise.');
      } catch (erreur) {
        suivant(erreur);
      }
      return;
    }
    suivant();
  }

  function exigerCompteOuInvite(requete, _reponse, suivant) {
    if (requete.erreurAuth) {
      suivant(requete.erreurAuth);
      return;
    }
    if (!requete.acteur || requete.acteur.type === 'anonymous') {
      try {
        refuser(CODES.NON_AUTHENTIFIE, 'Session utilisateur ou invité requise.');
      } catch (erreur) {
        suivant(erreur);
      }
      return;
    }
    suivant();
  }

  return {
    identifierActeur,
    exigerCompte: exigerCompteStrict,
    exigerCompteOuInvite,
    exigerCompteInterne: exigerCompte,
  };
}
