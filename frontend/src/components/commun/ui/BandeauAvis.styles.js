// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';
import { apparaitre, COURBE } from '@/styles/animations/animations.js';

// Carte centrée en bas ; liseré rouge si la partie est finie.
export const Bandeau = styled.div`
  position: fixed;
  bottom: calc(var(--marge-y) + ${({ theme }) => theme.espace(4)});
  inset-inline: 0;
  z-index: 20;
  margin-inline: auto; /* centré sans « transform », que l'animation utilise déjà */
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.espace(3)};
  width: min(40rem, calc(100vw - ${({ theme }) => theme.espace(8)}));
  padding: ${({ theme }) => theme.espace(3)} ${({ theme }) => theme.espace(4)};
  border: ${({ theme }) => theme.bordures.contour};
  border-left: 0.5rem solid ${({ theme, $important }) => ($important ? theme.couleurs.accent : theme.teintes.joueurs)};
  border-radius: ${({ theme }) => theme.rayons.md};
  background: ${({ theme }) => theme.couleurs.surface};
  color: ${({ theme }) => theme.couleurs.encre};
  box-shadow: ${({ theme }) => theme.ombres.bloc};
  animation: ${apparaitre} 300ms ${COURBE};

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Texte = styled.p`
  flex: 1 1 16rem;
  margin: 0;
  font-size: ${({ theme }) => theme.texte.sm};
  font-weight: ${({ theme }) => theme.graisses.moyenne};
`;

export const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.espace(2)};
`;
