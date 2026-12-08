// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';

// deux colonnes d'au moins 16rem, la deuxième passe en dessous s'il manque de place
export const Colonnes = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  align-items: start;
  gap: ${({ theme }) => theme.espace(4)} ${({ theme }) => theme.espace(5)};
`;

// le dé pis le message côte à côte
// min-height 3lh, même affaire, le message garde la place de 3 lignes même s'il est court
export const Resultat = styled.div`
  display: flex;
  align-items: flex-start;
  gap: ${({ theme }) => theme.espace(4)};
  margin-top: ${({ theme }) => theme.espace(4)};

  p {
    margin: 0;
    min-height: 3lh;
  }
`;
