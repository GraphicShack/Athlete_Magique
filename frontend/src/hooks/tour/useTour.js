// Responsabilité : prépare mon tour pour l'affichage (étape, message, boutons) pis envoie mes choix.

import useDemande from '@/hooks/useDemande.js';
import { faireAction } from '@/services/serveur/partie.js';
import { infosEtape, libelleAction, messageTour } from '@/utils/tour/textesTour.js';

// tour = reçu du serveur, joueur = celui qui joue, bloque = true pendant une anim
function useTour({ tour, joueur, roule, bloque }) {
  // null pendant que le dé roule, ça compte comme un changement donc le vieux refus s'efface
  const { enCours, erreur, faire } = useDemande(roule ? null : tour);
  const { numero, titre } = infosEtape(tour.etape);

  return {
    etape: numero,
    titreEtape: titre,
    enCours,
    message: erreur ?? messageTour({ tour, joueur, roule }),
    // le premier bouton est le principal, en rouge
    actions: tour.actions.map((action, rang) => ({
      id: action.type,
      libelle: libelleAction(action, tour),
      principal: rang === 0,
      inactif: bloque || enCours,
    })),
    jouer: (type, cible) => faire(() => faireAction(type, cible)),
  };
}

export default useTour;
