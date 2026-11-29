// Le message du serveur à afficher (disparaît après quelques secondes, sauf « ferme »).

import { useEffect, useState } from 'react';
import useBoite from '@/hooks/useBoite.js';
import { avisRecu, salonRecu } from '@/services/serveur/salon.js';
import { estVictoireForfait } from '@/utils/salon/victoireForfait.js';

const DUREE = 7000; // ms
const PERSISTANTS = ['ferme'];

function useAvis() {
  const avis = useBoite(avisRecu);
  const salon = useBoite(salonRecu);
  const [masque, setMasque] = useState(null); // le dernier avis fermé (ou expiré)

  const important = Boolean(avis && PERSISTANTS.includes(avis.type));

  useEffect(() => {
    if (!avis || important) return undefined;
    const minuteur = setTimeout(() => setMasque(avis), DUREE);
    return () => clearTimeout(minuteur);
  }, [avis, important]);

  const dejaMasque = avis === masque;
  const dansUnNouveauSalon = important && salon !== null;
  const aSaPage = estVictoireForfait(avis); // ForfaitPage l'affiche déjà
  const visible = avis && !dejaMasque && !dansUnNouveauSalon && !aSaPage ? avis : null;

  return { avis: visible, important, fermer: () => setMasque(avis) };
}

export default useAvis;
