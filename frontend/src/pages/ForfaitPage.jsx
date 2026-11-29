// Responsabilité : l'écran de victoire par forfait (/forfait), quand l'hôte quitte en pleine partie.

import { Navigate } from 'react-router-dom';
import Bouton from '@/components/commun/ui/Bouton.jsx';
import TitreArcEnCiel from '@/components/commun/ui/TitreArcEnCiel.jsx';
import PluieConfettis from '@/components/commun/ui/PluieConfettis.jsx';
import useBoite from '@/hooks/useBoite.js';
import { avisRecu } from '@/services/serveur/salon.js';
import { partieRecue } from '@/services/serveur/partie.js';
import { obtenirPersonnage } from '@/services/personnages.js';
import { estVictoireForfait, texteGagnants } from '@/utils/salon/victoireForfait.js';
import CHEMINS from '@/chemins.js';
import { Scene, Contenu, Perso, SousTitre, Message } from './ForfaitPage.styles.js';

function ForfaitPage() {
  const avis = useBoite(avisRecu);
  const partie = useBoite(partieRecue);

  // Arrivé ici sans victoire (ex. adresse tapée à la main) : retour à l'accueil.
  if (!estVictoireForfait(avis)) return <Navigate to={CHEMINS.accueil} replace />;

  const moi = partie?.joueurs.find(({ id }) => id === partie.idMoi);
  const perso = moi && obtenirPersonnage(moi.idPersonnage);

  return (
    <Scene>
      <Contenu>
        <TitreArcEnCiel>Victoire !</TitreArcEnCiel>
        {perso && <Perso src={perso.image} alt={perso.nom} />}
        <SousTitre>Par forfait</SousTitre>
        <Message>
          {avis.nomHote} (l'hôte) a quitté la partie. {texteGagnants(avis.gagnants)}
        </Message>
        <Bouton to={CHEMINS.accueil}>Retour à l'accueil</Bouton>
      </Contenu>
      <PluieConfettis nombre={70} />
    </Scene>
  );
}

export default ForfaitPage;
