// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';
import Liste from '@/components/commun/ui/Liste.jsx';
import { rondCentre } from '@/styles/base/utilitaires.js';

// les étapes côte à côte, elles passent à la ligne sur un petit écran
export const ListeEtapes = styled(Liste)`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.espace(3)} ${({ theme }) => theme.espace(6)};
`;

// une étape, sa pastille pis son nom sur le fond noir
export const Etape = styled.li`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.espace(2)};
  color: ${({ theme, $courante }) => ($courante ? theme.couleurs.texteSurPage : theme.couleurs.texteSurPageDoux)};
  font-weight: ${({ theme, $courante }) => ($courante ? theme.graisses.tresForte : theme.graisses.normale)};
`;

// rond avec un numéro, plein pis blanc pour l'étape en cours, juste un contour pour les autres
export const Pastille = styled.span`
  ${rondCentre}
  width: 2rem;
  height: 2rem;
  border: 0.125rem solid currentColor;
  background: ${({ theme, $courante }) => ($courante ? theme.couleurs.texteSurPage : 'transparent')};
  color: ${({ theme, $courante }) => ($courante ? theme.couleurs.encre : 'inherit')};
  font-family: ${({ theme }) => theme.polices.titre};
  font-size: ${({ theme }) => theme.texte.sm};
  font-weight: ${({ theme }) => theme.graisses.tresForte};
`;
