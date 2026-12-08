// Responsabilité : les petites animations réutilisables (fondu, apparaître, grandir…).

import { keyframes } from 'styled-components';

// courbe de vitesse, départ rapide pis arrivée en douceur
export const COURBE = 'cubic-bezier(0.32, 0.72, 0, 1)';

// apparaître en transparence
export const fondu = keyframes`
  from {
    opacity: 0;
  }
`;

// apparaître en montant un peu, genre les blocs d'une liste un après l'autre
export const apparaitre = keyframes`
  from {
    opacity: 0;
    transform: translateY(0.75rem);
  }
`;

// arriver en tournant, genre le bouton × de la fenêtre
export const tourner = keyframes`
  from {
    opacity: 0;
    transform: rotate(-135deg) scale(0.6);
  }
`;

// grandir à partir d'un petit rond de la couleur du bouton
export const grandir = keyframes`
  from {
    transform: scale(0.08);
    border-radius: 999px;
    background-color: var(--couleur-bouton);
  }
`;

// l'inverse de grandir, rapetisser en petit rond pis disparaître quand une fenêtre ferme
export const retrecir = keyframes`
  to {
    transform: scale(0.18);
    border-radius: 999px;
    opacity: 0;
  }
`;
