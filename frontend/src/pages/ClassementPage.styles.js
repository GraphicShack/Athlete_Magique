// Responsabilité : définir le style des blocs propres à cette page.

import styled from 'styled-components';
import { Page } from '@/components/commun/ui/MiseEnPage.js';

// toute la page jusqu'en bas de l'écran, c'est là que tombent les confettis
export const Scene = styled(Page)`
  position: relative;
  overflow: hidden;
`;

// la phrase sous le titre
export const SousTitre = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.couleurs.texteSurPageDoux};
`;

// les scores au-dessus des confettis pour rester lisibles, le padding laisse la place au cadre rétro
export const Scores = styled.div`
  position: relative;
  z-index: 2;
  padding: ${({ theme }) => theme.espace(4)};
`;
