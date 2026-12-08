// Responsabilité : garde le réglage « Réduire les animations » pis l'applique à toute la page.

import { useEffect, useState } from 'react';

// au départ on suit le réglage de l'ordi du joueur
const choixOrdinateur = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// send back [reduites, setReduites], comme useState
function useAnimationsReduites() {
  const [reduites, setReduites] = useState(choixOrdinateur);

  // on l'écrit sur <html data-animations>, le CSS pis les pions le lisent là
  useEffect(() => {
    document.documentElement.dataset.animations = reduites ? 'reduites' : 'completes';
  }, [reduites]);

  return [reduites, setReduites];
}

export default useAnimationsReduites;
