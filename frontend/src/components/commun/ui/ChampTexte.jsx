// Responsabilité : un champ texte avec son étiquette en haut.

import { useId } from 'react';
import { Groupe, Etiquette, Champ } from './ChampTexte.styles.js';

// l'étiquette pis le champ, reliés ensemble
// reçoit etiquette pis etiquetteCachee, le reste va au <input>. etiquetteCachee = cachée mais lue par les lecteurs d'écran
function ChampTexte({ etiquette, etiquetteCachee = false, ...props }) {
  // un id unique fait par React, pour relier l'étiquette au champ
  const id = useId();

  return (
    <Groupe>
      <Etiquette htmlFor={id} $cachee={etiquetteCachee}>
        {etiquette}
      </Etiquette>
      <Champ id={id} type="text" {...props} />
    </Groupe>
  );
}

export default ChampTexte;
