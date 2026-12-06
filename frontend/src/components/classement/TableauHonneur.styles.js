// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';

// le filtre, le choix coché est jaune pour ressortir sur le bandeau orange
export const Filtre = styled.span`
  --teinte: ${({ theme }) => theme.palette.jaune};
`;

// la zone du tableau a toujours la hauteur de 8 scores. S'il y en a plus ça défile dedans, scrollbar-gutter garde la place de la barre
export const Zone = styled.div`
  height: 31rem;
  overflow-y: auto;
  scrollbar-gutter: stable;

  @media ${({ theme }) => theme.medias.ordi} {
    height: 27.5rem;

    th,
    td {
      padding-block: ${({ theme }) => theme.espace(1)};
    }
  }
`;
