// Responsabilité : définir le style d'un morceau de pluie. Sa forme est la même que pour

import styled from 'styled-components';
import { pluie } from '@/styles/animations/confettis.js';
import { formeConfetti } from './Confettis.styles.js';

// un confetti, il part tout en haut à la position --x puis il tombe
export const Goutte = styled.span`
  ${formeConfetti}
  top: 0;
  left: var(--x);
  ${pluie}
`;
