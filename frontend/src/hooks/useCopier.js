// Responsabilité : garde le résultat d'une copie (copié ou erreur) pendant 2 sec.

import { useState } from 'react';
import { copierTexte } from '@/services/pressePapiers.js';

// send back le résultat de la copie pis la fonction copier. résultat = null, copie ou erreur
function useCopier() {
  const [etat, setEtat] = useState(null);

  // montre le résultat, puis l'efface après 2 sec
  const montrer = (resultat) => {
    setEtat(resultat);
    setTimeout(() => setEtat(null), 2000);
  };

  // copie le texte pis montre si ça a marché
  const copier = (texte) =>
    copierTexte(texte)
      .then(() => montrer('copie'))
      .catch(() => montrer('erreur'));

  return { etat, copier };
}

export default useCopier;
