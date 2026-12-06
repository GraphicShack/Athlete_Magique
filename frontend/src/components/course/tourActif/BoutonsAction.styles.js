// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';

// les boutons d'action en colonnes d'au moins 8rem
// --hauteur-bouton = la hauteur d'un bouton de 2 lignes, même la rangée vide, pour que le panneau bouge pas
export const Actions = styled.div`
  --hauteur-bouton: calc(2lh + 2 * ${({ theme }) => theme.espace(3)} + 0.25rem);
  min-height: var(--hauteur-bouton);
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr));
  gap: ${({ theme }) => theme.espace(2)};
  margin-top: ${({ theme }) => theme.espace(3)};

  & > button {
    min-height: var(--hauteur-bouton);
  }
`;
