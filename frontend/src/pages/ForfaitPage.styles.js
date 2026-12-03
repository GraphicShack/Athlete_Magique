// Responsabilité : définir le style des blocs propres à cette page.

import styled, { keyframes } from 'styled-components';
import { Page } from '@/components/commun/ui/MiseEnPage.js';

// Toute la page : c'est la zone où tombe la pluie de confettis.
export const Scene = styled(Page)`
  position: relative;
  overflow: hidden;
  min-height: calc(var(--hauteur-ecran) - 3rem);
`;

// Au-dessus des confettis, centré.
export const Contenu = styled.div`
  position: relative;
  z-index: 2;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.espace(5)};
  text-align: center;

  h1 {
    font-size: clamp(4rem, 14vw, 9rem);
  }
`;

const sauter = keyframes`
  from { translate: 0 0; }
  to { translate: 0 -0.75rem; }
`;

// Mon perso qui saute de joie.
export const Perso = styled.img`
  width: clamp(7rem, 22vh, 11rem);
  aspect-ratio: 1;
  object-fit: cover;
  border: ${({ theme }) => theme.bordures.contour};
  border-radius: 50%;
  box-shadow: ${({ theme }) => theme.ombres.cadre};
  animation: ${sauter} 0.6s ease-in-out infinite alternate;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const SousTitre = styled.h2`
  margin: 0;
  color: ${({ theme }) => theme.couleurs.texteSurPage};
  font-size: ${({ theme }) => theme.texte.xl};
  font-style: italic;
  font-weight: 900;
`;

export const Message = styled.p`
  max-width: 34rem;
  margin: 0;
  color: ${({ theme }) => theme.couleurs.texteSurPageDoux};
`;
