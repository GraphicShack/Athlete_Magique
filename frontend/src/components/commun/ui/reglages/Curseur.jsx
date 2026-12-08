// Responsabilité : un curseur (input range) aux couleurs du thème (ex. le volume).

import { Ligne, Textes, Nom, Aide } from './LigneReglage.js';
import { Glissiere } from './Curseur.styles.js';

// le nom, l'aide pis le curseur
// reçoit etiquette pis description, le reste va au <input type="range">
function Curseur({ etiquette, description, ...props }) {
  return (
    <Ligne>
      <Textes>
        <Nom>{etiquette}</Nom>
        {description && <Aide>{description}</Aide>}
      </Textes>
      <Glissiere type="range" {...props} />
    </Ligne>
  );
}

export default Curseur;
