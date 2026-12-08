// Responsabilité : le style commun des tableaux à rangées (tableau d'honneur, classement général).

import styled, { css } from 'styled-components';

// pour une colonne cachée sur cell, il manque de place
export const cacheSurCell = css`
  @media ${({ theme }) => theme.medias.cell} {
    display: none;
  }
`;

// tableau sur toute la largeur, avec un petit espace entre les rangées
// table-layout fixed -> la largeur des colonnes dépend pas de leur contenu
export const Tableau = styled.table`
  width: 100%;
  table-layout: fixed;
  border-collapse: separate;
  border-spacing: 0 ${({ theme }) => theme.espace(1.5)};

  th,
  td {
    padding: ${({ theme }) => theme.espace(2)};
  }
`;

// le titre d'une colonne, il reste visible quand ça défile
// $largeur, $droite pis $cacheSurCell. Sans largeur la colonne prend le reste
export const Titre = styled.th`
  position: sticky;
  top: 0;
  width: ${({ $largeur }) => $largeur};
  background: ${({ theme }) => theme.couleurs.surface};
  font-size: ${({ theme }) => theme.texte.sm};
  font-weight: ${({ theme }) => theme.graisses.forte};
  text-align: ${({ $droite }) => ($droite ? 'right' : 'left')};
  ${({ $cacheSurCell }) => $cacheSurCell && cacheSurCell}
`;

// une rangée avec un fond pâle pis des coins ronds, $enEvidence = jaune encadré en noir
export const Ligne = styled.tr`
  border-radius: ${({ theme }) => theme.rayons.sm};
  background: ${({ theme, $enEvidence }) => ($enEvidence ? theme.palette.jaune : theme.couleurs.gris100)};
  outline: ${({ theme, $enEvidence }) => ($enEvidence ? theme.bordures.contour : 'none')};
  outline-offset: -0.125rem; /* le contour reste à l'intérieur de la rangée */

  & > :first-child {
    border-radius: ${({ theme }) => `${theme.rayons.sm} 0 0 ${theme.rayons.sm}`};
  }
  & > :last-child {
    border-radius: ${({ theme }) => `0 ${theme.rayons.sm} ${theme.rayons.sm} 0`};
  }
`;

// un gros chiffre en italique pour le rang, le score ou le total
export const Chiffre = styled.td`
  font-family: ${({ theme }) => theme.polices.titre};
  font-size: ${({ theme }) => theme.texte.lg};
  font-style: italic;
  font-weight: 900;
  text-align: ${({ $droite }) => ($droite ? 'right' : 'left')};
`;

// le nom sur une seule ligne, avec « … » s'il est trop long, comme ça toutes les rangées ont la même hauteur
export const Joueur = styled.th`
  font-size: ${({ theme }) => theme.texte.sm};
  font-weight: ${({ theme }) => theme.graisses.tresForte};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;
