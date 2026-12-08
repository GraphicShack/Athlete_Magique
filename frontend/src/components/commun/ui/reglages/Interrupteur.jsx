// Responsabilité : une case à cocher affichée comme un interrupteur on/off.

import { Ligne, Textes, Nom, Aide } from './LigneReglage.js';
import { Bascule } from './Interrupteur.styles.js';

// le nom, l'aide pis l'interrupteur
// reçoit etiquette pis description, le reste va à la case à cocher
function Interrupteur({ etiquette, description, ...props }) {
  return (
    <Ligne>
      <Textes>
        <Nom>{etiquette}</Nom>
        {description && <Aide>{description}</Aide>}
      </Textes>
      <Bascule type="checkbox" role="switch" {...props} />
    </Ligne>
  );
}

export default Interrupteur;
