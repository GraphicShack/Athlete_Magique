// Responsabilité : définir le style de ce composant (styled-components).

import styled from 'styled-components';

// la couleur de la teinte, ou blanc si y'en a pas
const couleurTeinte = ({ theme, $teinte }) => theme.teintes[$teinte] ?? theme.couleurs.surface;

// la carte, fond blanc, contour noir, coins ronds pis cadre rétro
export const Cadre = styled.section`
  --teinte: ${couleurTeinte};
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  color: ${({ theme }) => theme.couleurs.encre};
  background: ${({ theme }) => theme.couleurs.surface};
  border: ${({ theme }) => theme.bordures.contour};
  border-radius: ${({ theme }) => theme.rayons.lg};
  box-shadow: ${({ theme, $enEvidence }) => ($enEvidence ? theme.ombres.cadreFort : theme.ombres.cadre)};
`;

// bandeau du titre de la couleur du sujet, le petit texte passe en dessous s'il manque de place
export const Bandeau = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.espace(1)} ${({ theme }) => theme.espace(4)};
  padding: ${({ theme }) => theme.espace(3)} ${({ theme }) => theme.espace(5)};
  background: ${couleurTeinte};
  border-bottom: ${({ theme }) => theme.bordures.contour};
`;

// titre en italique très gras comme dans le livret
export const Titre = styled.h2`
  margin: 0;
  font-size: ${({ theme }) => theme.texte.lg};
  font-style: italic;
  font-weight: 900;
`;

// petit texte à droite du titre
export const Aside = styled.span`
  font-size: ${({ theme }) => theme.texte.xs};
  font-weight: ${({ theme }) => theme.graisses.moyenne};
`;

// le contenu remplit le reste de la carte
export const Contenu = styled.div`
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  padding: ${({ theme }) => theme.espace(5)};
`;
