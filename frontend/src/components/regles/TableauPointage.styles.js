// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';

// tableau sur toute la largeur, avec une ligne fine entre les rangées
export const Tableau = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: ${({ theme }) => theme.texte.sm};

  th,
  td {
    padding: ${({ theme }) => theme.espace(2)} ${({ theme }) => theme.espace(3)};
    text-align: left;
    border-bottom: ${({ theme }) => theme.bordures.fine};
  }

  thead th {
    color: ${({ theme }) => theme.couleurs.gris700};
    font-weight: ${({ theme }) => theme.graisses.forte};
  }

  tbody th {
    font-weight: ${({ theme }) => theme.graisses.forte};
  }
`;
