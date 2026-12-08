// Responsabilité : le saut en arc d'un pion d'une case à l'autre.

import { css, keyframes } from 'styled-components';

// le temps d'un saut d'une case à l'autre en ms, le hook l'utilise aussi
export const DUREE_PAS = 300;

// le décalage pour une partie f du chemin qui reste, pis la hauteur h de l'arc à ce moment
const decalage = (f, h) =>
  `calc(var(--dx) * ${12.2 * f}cqw) calc(var(--dy) * ${11.8 * f}cqw - ${h}cqw)`;

// l'arc, on avance tout droit vers la case pis on monte puis on redescend
// translate pis pas transform, parce que transform sert déjà à coucher un pion tombé
const sauter = keyframes`
  0%   { translate: ${decalage(1, 0)}; }
  25%  { translate: ${decalage(0.75, 3)}; }
  50%  { translate: ${decalage(0.5, 4)}; }
  75%  { translate: ${decalage(0.25, 3)}; }
  100% { translate: 0 0; }
`;

// le style à mettre dans le pion qui saute
export const sautJeton = css`
  position: relative;
  z-index: 1;
  animation: ${sauter} ${DUREE_PAS}ms linear;
`;
