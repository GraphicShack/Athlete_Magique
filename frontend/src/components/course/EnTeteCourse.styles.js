// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';

// l'en-tête de la course, les étapes sont à droite
export const Bloc = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.espace(6)};
`;
