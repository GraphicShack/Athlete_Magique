// Responsabilité : l'en-tête de la course (fil d'étapes + « Quitter la partie »).

import EnTetePage from '@/components/commun/ui/EnTetePage.jsx';
import EtapesPartie from '@/components/commun/jeu/EtapesPartie.jsx';
import { quitterVite } from '@/services/serveur/salon.js';
import CHEMINS from '@/chemins.js';
import { Bloc } from './EnTeteCourse.styles.js';

// l'en-tête commun avec les étapes pis le bouton quitter
function EnTeteCourse() {
  const quitter = { libelle: 'Quitter la partie', to: CHEMINS.accueil, surClic: quitterVite };
  return (
    <Bloc>
      <EnTetePage lien={quitter} actions={<EtapesPartie etapeCourante={3} />} />
    </Bloc>
  );
}

export default EnTeteCourse;
