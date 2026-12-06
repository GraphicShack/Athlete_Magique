// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';
import ContenuPanneau from '@/components/commun/ui/ContenuPanneau.js';
import { cacheSurCell, Tableau } from '@/components/commun/ui/Tableau.styles.js';

// « Magicien · 1 victoire » sous le nom
export const Detail = styled.div`
  font-size: ${({ theme }) => theme.texte.xs};
  font-weight: ${({ theme }) => theme.graisses.normale};
  overflow: hidden;
  text-overflow: ellipsis;
`;

// les points de la course pis les étoiles, cachés sur cell
export const Points = styled.td`
  ${cacheSurCell}
  text-align: right;
`;

// le contenu prend toute la hauteur du panneau
export const Contenu = styled(ContenuPanneau)`
  flex: 1;
  display: flex;
  flex-direction: column;
`;

// les rangées se partagent la hauteur, celle des titres reste petite
export const TableauPlein = styled(Tableau)`
  flex: 1;

  th,
  td {
    padding-block: ${({ theme }) => theme.espace(1)};
  }
  thead {
    height: 1px;
  }
`;

// l'explication des égalités
export const Explication = styled.p`
  font-size: ${({ theme }) => theme.texte.xs};
`;
