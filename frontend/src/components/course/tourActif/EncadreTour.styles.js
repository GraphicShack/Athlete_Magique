// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';

// fond de la couleur du panneau très pâle, ou gris clair si c'est neutre
// min-height 3lh, le texte garde la place de 3 lignes donc le panneau change jamais de hauteur
export const Encadre = styled.div`
  padding: ${({ theme }) => theme.espace(3)};
  border-radius: ${({ theme }) => theme.rayons.sm};
  background: ${({ $neutre }) =>
    $neutre ? 'color-mix(in srgb, black 6%, white)' : 'color-mix(in srgb, var(--teinte) 25%, white)'};

  p {
    margin-bottom: 0;
    min-height: 3lh;
    font-size: ${({ theme }) => theme.texte.xs};
  }
`;

export const Titre = styled.h3`
  font-family: ${({ theme }) => theme.polices.texte};
  font-size: ${({ theme }) => theme.texte.md};
  margin-bottom: ${({ theme }) => theme.espace(2)};
`;
