// Responsabilité : le motif du fond qui glisse en boucle.
// Inspiration : CodePen « CSS Animated Loop Background Image » de Jeong Geum-dam, https://codepen.io/fkaus/pen/mdJVeOz (idée du motif qui glisse en boucle ; code refait).

import { css, keyframes } from 'styled-components';

// le côté d'un carreau du motif, en px pour le dessin pis en rem pour l'écran
export const TAILLE_MOTIF = 800;
export const COTE_MOTIF = `${TAILLE_MOTIF / 16}rem`;

// un carreau vers la droite pis un vers le haut, donc le motif monte en diagonale
const glisser = keyframes`
  from {
    transform: translate(0, 0);
  }
  to {
    transform: translate(${COTE_MOTIF}, -${COTE_MOTIF});
  }
`;

// le style à mettre dans le motif, un carreau toutes les 60 sec à vitesse égale
export const defilementFond = css`
  animation: ${glisser} 60s linear infinite;
`;
