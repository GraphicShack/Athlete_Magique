// Responsabilité : garde si une fenêtre est ouverte ou fermée.

import { useState } from 'react';

// send back si la fenêtre est ouverte, pis ouvrir pis fermer
function useFenetre() {
  const [ouverte, setOuverte] = useState(false);

  // ouvre la fenêtre
  const ouvrir = () => setOuverte(true);
  // ferme la fenêtre
  const fermer = () => setOuverte(false);

  return { ouverte, ouvrir, fermer };
}

export default useFenetre;
