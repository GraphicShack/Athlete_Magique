// Vérifie les données reçues du réseau.

import { CODES, refuser } from '../services/erreurs/ErreurJeu.js';

export const MAX_PSEUDO = 20;

// Sans espaces autour, 20 caractères max, « Invité » si vide.
export function validerPseudo(pseudo) {
  if (pseudo !== undefined && typeof pseudo !== 'string') refuser(CODES.DONNEES_INVALIDES, 'Pseudo invalide.');
  return (pseudo ?? '').trim().slice(0, MAX_PSEUDO) || 'Invité';
}

export function validerTexte(valeur, nom) {
  if (typeof valeur !== 'string' || valeur.length === 0) refuser(CODES.DONNEES_INVALIDES, `${nom} manquant.`);
  return valeur;
}

export function validerEntier(valeur, nom) {
  if (!Number.isInteger(valeur)) refuser(CODES.DONNEES_INVALIDES, `${nom} invalide.`);
  return valeur;
}

export function validerBool(valeur, nom) {
  if (typeof valeur !== 'boolean') refuser(CODES.DONNEES_INVALIDES, `${nom} invalide.`);
  return valeur;
}

// Optionnelle (HYPNOTISER, ECHANGER…).
export function validerCible(valeur) {
  if (valeur === undefined || valeur === null) return undefined;
  return validerTexte(valeur, 'Cible');
}
