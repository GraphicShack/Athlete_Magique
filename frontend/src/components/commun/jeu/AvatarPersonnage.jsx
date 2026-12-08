// Responsabilité : l'image du perso dans un rond (ou ses initiales si y'a pas d'image).

import { Rond, Image } from './AvatarPersonnage.styles.js';

// la largeur du rond pour chaque taille
const TAILLES = { sm: '2.1rem', md: '2.75rem', lg: '4rem' };

// l'image dans un rond de la taille demandée
// reçoit initiales si y'a pas d'image, image pis taille sm, md ou lg
function AvatarPersonnage({ initiales, image, taille = 'md' }) {
  return (
    // aria-hidden = juste décoratif, le nom du perso est déjà écrit à côté
    <Rond $taille={TAILLES[taille]} aria-hidden="true">
      {image ? <Image src={image} alt="" /> : initiales}
    </Rond>
  );
}

export default AvatarPersonnage;
