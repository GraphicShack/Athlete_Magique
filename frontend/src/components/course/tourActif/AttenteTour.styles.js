// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';

// tout est centré. min-height = la hauteur du tour actif, pour que le panneau garde sa taille quand c'est le tour d'un autre
export const Contenu = styled.div`
  flex: 1;
  min-height: 20.5625rem;

  @media (min-width: ${({ theme }) => theme.ecrans.md}) and (orientation: portrait) {
    min-height: 12.0625rem;
  }

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.espace(4)};
  text-align: center;

  p {
    margin: 0;
  }
`;

export const Titre = styled.h3`
  margin: 0;
  font-size: ${({ theme }) => theme.texte.xl};
  font-style: italic;
  font-weight: 900;
`;
