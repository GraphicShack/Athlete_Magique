// Responsabilité : le salon reçu du serveur, pis les demandes qu'on lui fait.

import { envoyer, ecouter } from '@/services/serveur/serveur.js';
import { creerBoite } from '@/utils/creerBoite.js';

// Le dernier salon reçu (null si aucun).
export const salonRecu = creerBoite(null);
ecouter('salon:etat', salonRecu.changer);

// Dernier message du serveur (ex. « Zoé a quitté la partie »), affiché par BandeauAvis.
export const avisRecu = creerBoite(null);
ecouter('salon:avis', avisRecu.changer);

// Mon pseudo, gardé pour si je rejoins un autre salon.
let monPseudo = 'Invité';

// Les demandes : chacune renvoie une promesse (erreur si le serveur refuse).
export function creerSalon(pseudo, { enInvite = false } = {}) {
  monPseudo = pseudo.trim() || 'Invité';
  return envoyer('salon:creer', {
    pseudo: monPseudo,
    ...(enInvite ? { enInvite: true } : {}),
  });
}
export const rejoindreSalon = (code) => envoyer('salon:rejoindre', { code, pseudo: monPseudo });
export const changerPlaces = (placesMax) => envoyer('salon:places', { placesMax });
export const changerVitesse = (vitesse) => envoyer('salon:vitesse', { vitesse }); // 'lente', 'normale' ou 'rapide'
export const ajouterBot = () => envoyer('salon:ajouterBot', {});
export const retirerJoueur = (idJoueur) => envoyer('salon:retirer', { idJoueur });
export const lancerPartie = () => envoyer('salon:lancer', {});
export const changerPret = (pret) => envoyer('salon:pret', { pret });
export const quitterSalon = () => envoyer('salon:quitter', {});
// On quitte la page même si le serveur ne répond pas.
export const quitterVite = () => quitterSalon().catch(() => {});
// N'importe qui du salon peut annuler : retour à la salle d'attente.
export const annulerPartie = () => envoyer('partie:annuler', {});
