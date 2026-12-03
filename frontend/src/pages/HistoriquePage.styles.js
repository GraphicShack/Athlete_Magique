// Responsabilité : style de la page d'historique des parties (/historique).

import styled from 'styled-components';

export const SousTitre = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.couleurs.texteSurPageDoux};
`;

export const Zone = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.espace(3)};
`;

export const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.espace(2)};
`;
