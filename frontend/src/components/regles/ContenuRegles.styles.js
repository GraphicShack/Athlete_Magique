// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';
import Panneau from '@/components/commun/ui/Panneau.jsx';

// une colonne, puis deux à partir d'un portable
export const Grille = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.espace(6)};

  @media ${({ theme }) => theme.medias.ordi} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

// panneau qui prend toute la largeur de la grille, pour les persos
export const PanneauLarge = styled(Panneau)`
  grid-column: 1 / -1;
`;

// autant de colonnes de 15rem que ça rentre
export const GrillePersonnages = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
  gap: ${({ theme }) => theme.espace(3)};
`;
