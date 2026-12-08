// Responsabilité : l'anim du dé qui roule pis s'arrête sur sa face.
// Inspiration : CodePen « 3D Dice with CSS » de jico, https://codepen.io/jico/pen/wvMpgog (code refait pour le projet).

import { css, keyframes } from 'styled-components';

// la durée d'un lancer en ms
const DUREE_ROULEMENT = 2200;

// on part d'un tour d'avance sur chaque axe pis on ralentit jusqu'à la bonne face, comme ça le dé culbute au lieu de tourbillonner
const rouler = keyframes`
  from {
    transform: rotateX(calc(var(--rx) + 360deg)) rotateY(calc(var(--ry) + 360deg));
  }
  to {
    transform: rotateX(var(--rx)) rotateY(var(--ry));
  }
`;

// le style à mettre dans le cube pour le faire rouler une fois
export const roulement = css`
  animation: ${rouler} ${DUREE_ROULEMENT}ms cubic-bezier(0.33, 1, 0.68, 1);

`;
