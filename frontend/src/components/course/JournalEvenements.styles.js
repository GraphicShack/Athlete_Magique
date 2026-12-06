// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';
import Liste from '@/components/commun/ui/Liste.jsx';

// la liste défile, elle prend la place dispo sur ordi pis max 22rem ailleurs
export const ListeEvenements = styled(Liste)`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.espace(2)};
  max-height: 22rem;
`;

// un événement, « Tour N » à gauche pis le texte à droite
export const Ligne = styled.li`
  display: grid;
  grid-template-columns: auto 1fr;
  gap: ${({ theme }) => theme.espace(5)};
  align-items: baseline;
  padding: ${({ theme }) => theme.espace(2.5)} ${({ theme }) => theme.espace(4)};
  border-radius: ${({ theme }) => theme.rayons.sm};
  background: ${({ $recent }) => ($recent ? 'color-mix(in srgb, var(--teinte) 40%, white)' : 'color-mix(in srgb, var(--teinte) 16%, white)')};
  font-size: ${({ theme }) => theme.texte.sm};
`;

// « Tour N » en gras, sur une seule ligne
export const Tour = styled.span`
  font-weight: ${({ theme }) => theme.graisses.forte};
  white-space: nowrap;
`;
