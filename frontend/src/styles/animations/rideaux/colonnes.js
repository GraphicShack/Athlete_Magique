// Responsabilité : découpe une page en colonnes avec un masque CSS (pour les rideaux à colonnes).

import { css } from 'styled-components';

// le masque dit ce qu'on voit de la page, une couche par colonne collée en haut ou en bas
// bords = le bord de chaque colonne, de gauche à droite
export const masqueColonnes = (bords) => css`
  mask-image: ${bords.map(() => 'linear-gradient(#000 0 0)').join(', ')};
  mask-repeat: no-repeat;
  mask-position: ${bords.map((bord, rang) => `${(rang * 100) / (bords.length - 1)}% ${bord}`).join(', ')};
`;

// la taille de chaque colonne. hauteur 100 = visible au complet, 0 = cachée
// +0,5 % de largeur pour pas voir de fente entre 2 colonnes
export const tailleColonnes = (hauteurs) =>
  `mask-size: ${hauteurs.map((hauteur) => `${100 / hauteurs.length + 0.5}% ${hauteur.toFixed(1)}%`).join(', ')};`;
