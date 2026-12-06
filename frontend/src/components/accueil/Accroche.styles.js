// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';

// les éléments un en dessous de l'autre
export const Bloc = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.espace(4)};

  @media ${({ theme }) => theme.medias.ordi} {
    gap: ${({ theme }) => theme.espace(3)};
  }
`;

// le logo en haut de l'accroche, plus gros que dans l'en-tête des autres pages
export const GrandLogo = styled.img`
  display: block;
  width: clamp(11rem, 20vw, 15rem);
  height: auto;
`;

// gros slogan en italique très gras, sa taille suit la largeur de l'écran jusqu'à 3,25rem
export const Slogan = styled.h1`
  margin: 0;
  font-family: ${({ theme }) => theme.polices.titre};
  font-size: clamp(2.25rem, 4.2vw, 3.25rem);
  font-style: italic;
  font-weight: 900;
  line-height: 1;
  letter-spacing: -0.02em;
`;

// une ligne du slogan dans une couleur de la palette, genre $couleur="jaune"
export const Ligne = styled.span`
  display: block;
  color: ${({ theme, $couleur }) => theme.palette[$couleur]};
`;

// petit texte gris clair, pas trop large pour rester lisible
export const Texte = styled.p`
  margin: 0;
  max-width: 36rem;
  font-size: ${({ theme }) => theme.texte.lg};
  color: ${({ theme }) => theme.couleurs.texteSurPageDoux};
`;
