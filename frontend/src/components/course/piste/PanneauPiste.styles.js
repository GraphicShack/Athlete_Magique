// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';

// la place du plateau dans le panneau
// container-type size donne la taille de la zone au plateau, comme ça il rentre sans dépasser
export const ZonePlateau = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;

  @media ${({ theme }) => theme.medias.ordi} {
    flex: 1;
    min-height: 0;
    container-type: size;
  }
`;

// la légende en petit sous le plateau
export const ZoneLegende = styled.div`
`;
