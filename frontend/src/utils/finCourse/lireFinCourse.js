// Responsabilité : préparer les propriétaires et les pions pour l'écran de fin.

import { obtenirPersonnage } from '@/services/personnages.js';

export function lireFinCourse(fin) {
  if (!fin) return null;
  return {
    ...fin,
    joueurs: fin.joueurs.map((joueur) => ({
      ...joueur,
      personnages: (joueur.personnages ?? [joueur.idPersonnage]).map(obtenirPersonnage),
    })),
    pions: (fin.pions ?? fin.joueurs).map((pion) => ({
      ...pion, personnage: obtenirPersonnage(pion.idPersonnage),
    })),
  };
}
