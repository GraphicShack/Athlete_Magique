// Amène les gagnants à l'écran de victoire quand l'hôte quitte en pleine partie.

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useBoite from '@/hooks/useBoite.js';
import { avisRecu } from '@/services/serveur/salon.js';
import { estVictoireForfait } from '@/utils/salon/victoireForfait.js';
import CHEMINS from '@/chemins.js';

function useVictoireForfait() {
  const avis = useBoite(avisRecu);
  const naviguer = useNavigate();

  useEffect(() => {
    if (estVictoireForfait(avis)) naviguer(CHEMINS.forfait, { replace: true, viewTransition: true });
  }, [avis, naviguer]);
}

export default useVictoireForfait;
