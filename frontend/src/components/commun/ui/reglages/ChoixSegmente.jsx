// Responsabilité : une ligne de réglage avec son nom à gauche pis une BarreChoix à droite.

import { useId } from 'react';
import { Ligne, Textes, Nom, Aide } from './LigneReglage.js';
import BarreChoix from './BarreChoix.jsx';

// le nom du réglage, l'aide pis la barre de choix
// reçoit etiquette pis description, le reste va à BarreChoix
function ChoixSegmente({ etiquette, description, ...props }) {
  // relie la barre à son nom pour les lecteurs d'écran
  const idEtiquette = useId();

  return (
    // ici la ligne est une <div> parce qu'un <label> peut pas contenir plusieurs boutons radio
    <Ligne as="div">
      <Textes>
        <Nom id={idEtiquette}>{etiquette}</Nom>
        {description && <Aide>{description}</Aide>}
      </Textes>
      <BarreChoix {...props} aria-labelledby={idEtiquette} />
    </Ligne>
  );
}

export default ChoixSegmente;
