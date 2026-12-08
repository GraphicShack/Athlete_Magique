// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';

// les joueurs côte à côte, ou un en dessous de l'autre s'il manque de place
export const Grille = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
  gap: ${({ theme }) => theme.espace(5)};
`;

// un joueur, sa carte pis le reste centré en dessous
export const Colonne = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr); /* la carte dépasse jamais sa colonne */
  min-width: 0;
  justify-items: center;
  align-content: start;
  gap: ${({ theme }) => theme.espace(5)};
  color: ${({ theme }) => theme.couleurs.texteSurPage};
`;

// la liste autour de la carte, parce que CarteJoueur est un <li>
export const Carte = styled.ul`
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
`;
