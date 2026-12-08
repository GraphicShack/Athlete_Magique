// Responsabilité : le carrousel en coverflow (la carte du centre de face, les autres en perspective).
// Inspiration : l'exemple « Coverflow » de Motion (motion.dev), https://images.motion.dev/examples/stage/react/gallery-odd-lights-coverflow/v-07b8c907e0fa/stage.mp4 (refait en CSS, sans la librairie).

import useDefilement from '@/hooks/useDefilement.js';
import { modulo, placement } from '@/utils/placement.js';
import { Cadre, Scene, Diapo, Fleche } from './Carrousel.styles.js';

const CARTES_VISIBLES = 4; // nombre maximum de cartes affichées de chaque côté du centre

// les cartes en coverflow, les flèches, le clic, le glisser ou le clavier changent la carte du centre
// reçoit elements, indexActif, onChange, rendu, libelle pis largeur. rendu = une fonction qui dessine une carte
function Carrousel({ elements, indexActif, onChange, rendu, libelle, largeur = '17rem' }) {
  const total = elements.length;
  const { position, enMouvement, aller, gestionnaires } = useDefilement({ indexActif, total, onChange });

  // autant de cartes à gauche qu'à droite, avec un nombre pair celle d'en face est dessinée 2 fois
  const parCote = Math.min(CARTES_VISIBLES, Math.floor(total / 2));

  // les places à dessiner autour du centre, plus 1 cachée de chaque bord pour qu'elle arrive en douceur
  // la place 7 d'une liste de 6 montre la carte 1, donc ça boucle sans fin
  const centre = Math.round(position); // la place la plus proche du centre (même pendant un glisser)
  const places = Array.from({ length: 2 * (parCote + 1) + 1 }, (_, i) => centre - parCote - 1 + i);

  // les flèches gauche pis droite du clavier
  function surClavier(evenement) {
    if (evenement.key === 'ArrowLeft') aller(centre - 1);
    if (evenement.key === 'ArrowRight') aller(centre + 1);
  }

  return (
    <Cadre>
      <Fleche type="button" onClick={() => aller(centre - 1)} aria-label="Précédent">
        ‹
      </Fleche>

      <Scene
        tabIndex={0}
        onKeyDown={surClavier}
        {...gestionnaires}
        role="group"
        aria-roledescription="carrousel"
        aria-label={`${indexActif + 1} sur ${total} : ${libelle(elements[indexActif])}`}
      >
        {places.map((place) => {
          const ecart = place - position; // distance au centre
          const auCentre = place === centre;
          return (
            <Diapo
              key={place}
              $largeur={largeur}
              $auCentre={auCentre}
              $enMouvement={enMouvement}
              $cachee={Math.abs(ecart) > parCote}
              style={{
                transform: placement(ecart),
                zIndex: Math.round(100 - Math.abs(ecart) * 10), // les plus proches passent devant
              }}
              onClick={auCentre ? undefined : () => aller(place)} // clic sur une carte de côté : elle vient au centre
              aria-hidden={!auCentre} // les lecteurs d'écran ne lisent que la carte du centre
            >
              {rendu(elements[modulo(place, total)])}
            </Diapo>
          );
        })}
      </Scene>

      <Fleche type="button" onClick={() => aller(centre + 1)} aria-label="Suivant">
        ›
      </Fleche>
    </Cadre>
  );
}

export default Carrousel;
