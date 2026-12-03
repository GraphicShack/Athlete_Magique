// Bandeau en bas de l'écran pour les messages du serveur.

import Bouton from '@/components/commun/ui/Bouton.jsx';
import PetitBouton from '@/components/commun/ui/PetitBouton.jsx';
import useAvis from '@/hooks/salon/useAvis.js';
import CHEMINS from '@/chemins.js';
import { Bandeau, Texte, Actions } from './BandeauAvis.styles.js';

function BandeauAvis() {
  const { avis, important, fermer } = useAvis();
  if (!avis) return null;

  return (
    <Bandeau role={important ? 'alert' : 'status'} $important={important}>
      <Texte>{avis.message}</Texte>
      <Actions>
        {/* La partie est finie pour moi : je retourne à l'accueil. */}
        {important && (
          <Bouton to={CHEMINS.accueil} onClick={fermer}>
            Retour à l'accueil
          </Bouton>
        )}
        <PetitBouton onClick={fermer} aria-label="Fermer le message">
          Fermer
        </PetitBouton>
      </Actions>
    </Bandeau>
  );
}

export default BandeauAvis;
