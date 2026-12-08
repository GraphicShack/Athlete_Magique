// Responsabilité : définir le style des blocs propres à cette page (disposition, espaces…).

import styled, { css } from 'styled-components';

// une colonne sur cell qui défile, sur ordi l'en-tête pis deux colonnes qui rentrent dans l'écran
export const Ecran = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.espace(6)};

  @media ${({ theme }) => theme.medias.ordi} {
    display: grid;
    height: calc(var(--hauteur-ecran) - 3rem);
    grid-template-columns: minmax(0, 1fr) minmax(20rem, min(32rem, 36%));
    grid-template-rows: auto minmax(0, 1fr);
    grid-template-areas:
      'entete entete'
      'gauche droite';
    column-gap: ${({ theme }) => theme.espace(8)};
    row-gap: ${({ theme }) => theme.espace(5)};
  }
`;

export const EnTete = styled.div`
  grid-area: entete;
`;

// une colonne, les blocs un en dessous de l'autre
export const Colonne = styled.div`
  grid-area: ${({ $cote }) => $cote};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.espace(6)};
  min-width: 0;
  min-height: 0;

  @media ${({ theme }) => theme.medias.ordi} {
    gap: ${({ theme }) => theme.espace(5)};
    padding-bottom: ${({ $cote }) => ($cote === 'droite' ? '4rem' : 0)};
  }
`;

// la hauteur d'un bloc sur ordi, remplit = prend la place qui reste, contenu = juste ce qu'il faut
const TAILLES = {
  remplit: css`
    flex: 1 1 0;
  `,
  contenu: css`
    flex: 0 0 auto;
  `,
};

// un bloc, sa carte s'étire pour le remplir
export const Bloc = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 0;

  & > * {
    flex: 1;
    min-height: 0;
  }

  @media ${({ theme }) => theme.medias.ordi} {
    ${({ $taille }) => TAILLES[$taille]}
  }
`;
