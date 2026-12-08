// Responsabilité : le fondu d'un pion téléporté (il disparaît en tournant, pis il réapparaît ailleurs).

import { css, keyframes } from 'styled-components';

// le temps pour disparaître, pis pareil pour réapparaître, en ms. Le hook l'utilise aussi
export const DUREE_FONDU = 600;

// un demi-tour pour disparaître, l'autre pour réapparaître, un tour complet en tout
// scale pis rotate pis pas transform, parce que transform sert déjà à coucher un pion tombé
const disparaitre = keyframes`
  to {
    opacity: 0;
    scale: 0.3;
    rotate: 180deg;
  }
`;

const reapparaitre = keyframes`
  from {
    opacity: 0;
    scale: 0.3;
    rotate: -180deg;
  }
`;

// le style à mettre dans le pion selon le fondu, sortie ou entree
export const FONDUS = {
  sortie: css`
    animation: ${disparaitre} ${DUREE_FONDU}ms ease-in forwards;
  `,
  entree: css`
    animation: ${reapparaitre} ${DUREE_FONDU}ms ease-out;
  `,
};
