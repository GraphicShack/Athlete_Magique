// Responsabilité : pendant que mon dé roule, garde l'ancien écran (sinon on dévoile le résultat).

import { useEffect, useState } from 'react';
import { estMonTour } from '@/utils/course/joueurs.js';

// send back vue, la partie à montrer, pis de avec valeur, roule pis surArret
function usePartieAffichee(partie) {
  const [avant, setAvant] = useState(partie); // la dernière partie montrée au complet

  const monTour = estMonTour(partie);
  const memeTour = partie.tour.numero === avant.tour.numero;
  const roule = monTour && memeTour && partie.tour.de.lancers > avant.tour.de.lancers;

  useEffect(() => {
    if (!roule) setAvant(partie);
  }, [partie, roule]);

  return {
    vue: roule ? avant : partie,
    de: { valeur: partie.tour.de.valeur, roule, surArret: () => setAvant(partie) },
  };
}

export default usePartieAffichee;
