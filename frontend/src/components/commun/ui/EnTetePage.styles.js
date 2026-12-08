// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';
import { Link } from 'react-router-dom';

// logo à gauche, lien à droite, le lien passe en dessous s'il manque de place
export const Bandeau = styled.header`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.espace(3)};
`;

// le logo pis ce qui va avec
export const Marque = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.espace(3)};
`;

// les actions pis le lien
export const Droite = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.espace(4)};
`;

// le logo, on fixe sa hauteur pis la largeur suit pour garder ses proportions
export const Logo = styled.img`
  display: block;
  height: clamp(2.75rem, 8vw, 4rem);
  width: auto;
`;

// lien blanc souligné sur le fond noir
export const Lien = styled(Link)`
  color: ${({ theme }) => theme.couleurs.texteSurPage};
  font-weight: ${({ theme }) => theme.graisses.moyenne};
  text-underline-offset: 0.1875rem;
`;
