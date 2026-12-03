// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';

// Les éléments l'un sous l'autre.
export const Bloc = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.espace(2)};
`;

// Les champs de connexion/inscription : côte à côte sur ordi, l'un sous l'autre sur cell.
export const Champs = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.espace(2)};

  @media ${({ theme }) => theme.medias.ordi} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const Message = styled.p`
  margin: 0;
  font-size: ${({ theme }) => theme.texte.xs};
  color: ${({ theme }) => theme.couleurs.gris700};
`;

export const ActionsConnecte = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.espace(2)};
`;

// Bouton qui ressemble à un lien pour basculer connexion <-> inscription ou se déconnecter.
export const LienCreer = styled.button`
  align-self: center;
  padding: 0;
  border: none;
  background: none;
  color: ${({ theme }) => theme.couleurs.encre};
  font-size: ${({ theme }) => theme.texte.sm};
  text-decoration: underline;
  text-underline-offset: 0.1875rem;
  cursor: pointer;
`;
