// Responsabilité : une ligne de réglage : le nom à gauche, le contrôle à droite.

import styled from 'styled-components';

// une ligne de réglage. C'est un <label> donc cliquer n'importe où sur la ligne active le contrôle
export const Ligne = styled.label`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.espace(2)} ${({ theme }) => theme.espace(4)};
  padding: ${({ theme }) => theme.espace(3)} 0;
  border-bottom: ${({ theme }) => theme.bordures.fine};
  cursor: pointer;

  &:first-child {
    padding-top: 0;
  }

  &:last-child {
    padding-bottom: 0;
    border-bottom: none;
  }
`;

// le texte prend la place libre, donc un petit interrupteur reste à droite même sur cell
export const Textes = styled.span`
  flex: 1 1 8rem;
  display: flex;
  flex-direction: column;
`;

// le nom du réglage, en gras
export const Nom = styled.span`
  font-weight: ${({ theme }) => theme.graisses.forte};
`;

// petite phrase d'aide sous le nom
export const Aide = styled.span`
  font-size: ${({ theme }) => theme.texte.sm};
  color: ${({ theme }) => theme.couleurs.gris700};
`;
