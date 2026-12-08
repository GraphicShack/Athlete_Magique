// Responsabilité : définir le style des blocs propres à cette page (disposition, espaces…).

import styled from 'styled-components';

// la page, l'en-tête puis la grille
export const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.espace(4)};

  @media ${({ theme }) => theme.medias.ordi} {
    gap: ${({ theme }) => theme.espace(2)};
  }
`;

// une colonne sur cell, à partir de la tablette deux colonnes pis les persos en dessous
export const Grille = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.espace(8)};

  @media ${({ theme }) => theme.medias.tablette} {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(19rem, 24rem);
    grid-template-areas:
      'accroche    connexion'
      'personnages personnages';
    align-items: center;
    column-gap: ${({ theme }) => theme.espace(10)};
    row-gap: ${({ theme }) => theme.espace(5)};
  }
`;

// chaque bloc va dans la zone de la grille qui a son nom
export const Zone = styled.div`
  grid-area: ${({ $zone }) => $zone};

  @media ${({ theme }) => theme.medias.ordi} {
    /* La place des boutons Règles pis Paramètres. */
    margin-right: ${({ $zone }) => ($zone === 'personnages' ? '7.5rem' : 0)};
  }
`;
