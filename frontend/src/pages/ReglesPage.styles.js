// Responsabilité : définir le style des blocs propres à cette page (disposition, espaces…).

import styled from 'styled-components';

// la page, les blocs un en dessous de l'autre
export const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.espace(6)};
`;

// le titre pis le petit résumé du jeu, pas trop large pour rester lisible
export const Introduction = styled.div`
  max-width: 48rem;

  p {
    margin: 0;
    margin-top: ${({ theme }) => theme.espace(3)};
    color: ${({ theme }) => theme.couleurs.texteSurPageDoux};
  }
`;

// la dernière case de la grille des règles, garde la place de la mascotte en bas à droite
export const EmplacementMascotte = styled.div`
  margin-bottom: -1.5rem;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-width: 0;

  @media ${({ theme }) => theme.medias.ordi} {
    grid-column: 2;
  }
`;

// sticky -> la mascotte reste collée en bas de l'écran tant que sa case est visible
export const Mascotte = styled.div`
  position: sticky;
  bottom: 0;
  align-self: flex-end;
  max-width: 100%;
`;
