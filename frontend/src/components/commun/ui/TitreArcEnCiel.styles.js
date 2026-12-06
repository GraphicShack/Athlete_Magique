// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';
import { flottement } from '@/styles/animations/flottement.js';

// sur ordi toujours la même taille parce qu'il est souvent à côté du logo, sur cell ça suit la largeur
export const Titre = styled.h1`
  margin: 0;
  font-family: ${({ theme }) => theme.polices.titre};
  font-size: clamp(2.25rem, 6vw, 4.5rem);
  font-weight: 900;
  line-height: 0.95;
  letter-spacing: -0.02em;
  text-transform: uppercase;

  @media ${({ theme }) => theme.medias.ordi} {
    font-size: 3.25rem;
  }
`;

// un mot du titre, il passe à la ligne au complet
export const Mot = styled.span`
  display: inline-block;
`;

// une lettre du titre, qui flotte
export const Lettre = styled.span`
  display: inline-block;
  ${flottement}
`;
