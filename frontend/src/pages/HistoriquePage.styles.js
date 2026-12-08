// Responsabilité : style de la page d'historique des parties (/historique).

import styled from 'styled-components';
import { cacheSurCell, Chiffre } from '@/components/commun/ui/Tableau.styles.js';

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

export const StatutCell = styled.td`
  ${cacheSurCell}
`;

export const ScoreCell = styled(Chiffre)`
  @media ${({ theme }) => theme.medias.cell} {
    border-radius: ${({ theme }) => `0 ${theme.rayons.sm} ${theme.rayons.sm} 0`};
  }
`;

export const DateCell = styled.td`
  ${cacheSurCell}
  color: ${({ theme }) => theme.couleurs.gris700};
  font-size: ${({ theme }) => theme.texte.sm};
  text-align: right;
  white-space: nowrap;
`;
