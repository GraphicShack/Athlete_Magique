// Responsabilité : authentification compte, session invité, historique et score invité.

import {
  demander,
  getGuestSessionIdClient,
  getJwtClient,
  rafraichirAuthentificationSocket,
  setGuestSessionIdClient,
  setJwtClient,
} from '@/services/serveur/serveur.js';
import { creerBoite } from '@/utils/creerBoite.js';

export const utilisateurRecu = creerBoite(null);
export const profilChargeRecu = creerBoite(import.meta.env.MODE !== 'enligne');

export async function chargerProfil() {
  try {
    const jwt = await getJwtClient();
    if (!jwt) {
      utilisateurRecu.changer(null);
      return null;
    }
    const profil = await demander('/api/profil');
    if (profil?.authentifie && profil.utilisateur) {
      utilisateurRecu.changer(profil.utilisateur);
      return profil.utilisateur;
    }
    await setJwtClient(null);
    utilisateurRecu.changer(null);
    return null;
  } catch {
    await setJwtClient(null);
    utilisateurRecu.changer(null);
    return null;
  } finally {
    profilChargeRecu.changer(true);
  }
}

export async function inscrireCompte({ pseudo, courriel, motDePasse }) {
  const res = await demander('/api/comptes', {
    method: 'POST',
    body: { pseudo, courriel, motDePasse },
  });
  await setJwtClient(res.jeton);
  utilisateurRecu.changer(res.utilisateur);
  profilChargeRecu.changer(true);
  await rafraichirAuthentificationSocket();
  return res.utilisateur;
}

export async function connecterCompte({ courriel, motDePasse }) {
  const res = await demander('/api/connexion', {
    method: 'POST',
    body: { courriel, motDePasse },
  });
  await setJwtClient(res.jeton);
  utilisateurRecu.changer(res.utilisateur);
  profilChargeRecu.changer(true);
  await rafraichirAuthentificationSocket();
  return res.utilisateur;
}

export async function deconnecterCompte() {
  try {
    await demander('/api/deconnexion', { method: 'POST' });
  } catch {
    // Nettoie localement même si le serveur n'est pas joignable
  }
  await setJwtClient(null);
  utilisateurRecu.changer(null);
  profilChargeRecu.changer(true);
  await rafraichirAuthentificationSocket();
}

export async function preparerSessionInvite(pseudo) {
  const guestSessionId = await getGuestSessionIdClient();
  try {
    const res = await demander('/api/invites/session', {
      method: 'POST',
      body: { guestSessionId, pseudo },
    });
    if (res?.guestSessionId) {
      await setGuestSessionIdClient(res.guestSessionId);
      await rafraichirAuthentificationSocket();
    }
    return res;
  } catch {
    // En mode simulation locale sans backend, la création de salon continue sans erreur
    return { guestSessionId, pseudo, type: 'invite' };
  }
}

export async function obtenirHistorique(limite = 20, decalage = 0) {
  return demander(`/api/historique?limite=${limite}&decalage=${decalage}`);
}

export async function obtenirDetailPartie(idPartie) {
  return demander(`/api/historique/${idPartie}`);
}

export async function enregistrerScoreInvite(pseudo, gameId = null) {
  return demander('/api/honneur/invite', {
    method: 'POST',
    body: { pseudo, gameId },
  });
}

// Restaure automatiquement la session compte si un JWT est présent au chargement.
if (import.meta.env.MODE === 'enligne') {
  chargerProfil();
}
