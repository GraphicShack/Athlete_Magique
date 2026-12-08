// Responsabilité : ce que le faux serveur répond aux demandes du salon.

import SALON_EXEMPLE from '@/data/exemples/salonExemple.aSupprimer.js';
import { genererCode } from '@/utils/salon/genererCode.js';
import { retirerJoueur, ajouterBot } from '@/utils/salon/joueursSalon.aSupprimer.js';

// Pour essayer comme invité (pas l'hôte) : ouvrir /configuration?invite.
const vueInvite = new URLSearchParams(window.location.search).has('invite');

// Le salon au départ, avec un code tiré au hasard (il change quand on recharge la page).
export const SALON_DEPART = { ...SALON_EXEMPLE, idMoi: vueInvite ? 'j2' : 'j1', code: genererCode() };

// L'hôte prend le pseudo tapé à l'accueil.
const nommerHote = (joueurs, pseudo) => joueurs.map((joueur) => (joueur.hote ? { ...joueur, nom: pseudo } : joueur));

// Pour chaque demande : le nouveau salon.
const REPONSES = {
  'salon:creer': (salon, { pseudo }) => ({ ...salon, statut: 'attente', joueurs: nommerHote(salon.joueurs, pseudo) }),
  'salon:places': (salon, { placesMax }) => {
    if (![2, 3, 4].includes(placesMax)) throw new Error('Il faut entre 2 et 4 places.');
    if (salon.joueurs.length > placesMax) throw new Error("Retire d'abord les joueurs en trop.");
    return { ...salon, placesMax };
  },
  'salon:vitesse': (salon, { vitesse }) => ({ ...salon, vitesseBots: vitesse }),
  'salon:ajouterBot': (salon) => {
    if (salon.joueurs.length >= salon.placesMax) throw new Error('Le salon est complet.');
    return { ...salon, joueurs: ajouterBot(salon.joueurs) };
  },
  'salon:retirer': (salon, { idJoueur }) => ({ ...salon, joueurs: retirerJoueur(salon.joueurs, idJoueur) }),
  // Un seul salon existe ici, donc un autre code est refusé.
  'salon:rejoindre': (salon, { code }) => {
    if (code !== salon.code) throw new Error(`Aucune partie avec le code ${code}.`);
    return salon;
  },
};

// Au lancement, des bots prennent les places libres.
export function remplirDeBots(salon) {
  if (![2, 3, 4].includes(salon.placesMax) || salon.joueurs.length > salon.placesMax) {
    throw new Error('Le salon doit accueillir entre 2 et 4 joueurs.');
  }
  if (salon.joueurs.length === salon.placesMax) return salon;
  return remplirDeBots({ ...salon, joueurs: ajouterBot(salon.joueurs) });
}

// Les joueurs du salon, prêts à commencer une partie (numero : leur place dans le salon).
export function joueursDuSalon(salon) {
  return salon.joueurs.map(({ id, nom, bot }, rang) => ({ id, numero: rang + 1, nom, bot, points: 0, victoires: 0 }));
}

// Renvoie le salon après cette demande.
export function repondreSalon(salon, message, donnees) {
  return REPONSES[message](salon, donnees);
}
