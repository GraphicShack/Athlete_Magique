// Responsabilité : une fenêtre par-dessus la page (règles, paramètres, duel), sans changer de page.

import { useEffect, useId, useRef, useState } from 'react';
import { DUREE_FERMETURE, Dialogue, Cadre, EnTete, Titre, BoutonFermer, Corps } from './FenetreModale.styles.js';

// ouvre ou ferme la fenêtre avec une anim selon ouverte
// reçoit ouverte, onFermer, titre, teinte, largeur pis children. children peut être une fonction qui reçoit fermer, pour un bouton qui ferme avec l'anim
function FenetreModale({ ouverte, onFermer, titre, teinte = 'regles', largeur = '72rem', children }) {
  const dialogue = useRef(null); // l'élément <dialog> de la page
  const [enFermeture, setEnFermeture] = useState(false); // true pendant l'animation de fermeture
  const idTitre = useId(); // relie la fenêtre à son titre, pour les lecteurs d'écran

  // ouvre ou ferme le <dialog> quand ouverte change
  useEffect(() => {
    const element = dialogue.current;
    if (ouverte && !element.open) element.showModal();
    if (!ouverte && element.open) element.close();
  }, [ouverte]);

  // le joueur ferme -> on joue l'anim, puis on ferme pour vrai
  function fermer() {
    if (enFermeture) return;
    setEnFermeture(true);
    setTimeout(() => {
      dialogue.current?.close(); // « ?. » : rien à fermer si la fenêtre a déjà quitté la page
      setEnFermeture(false);
      onFermer();
    }, DUREE_FERMETURE);
  }

  // escape remplace la fermeture du navigateur par la nôtre, avec l'anim
  function surEchap(evenement) {
    evenement.preventDefault();
    fermer();
  }

  // un clic sur le fond en dehors du cadre ferme la fenêtre
  function surClic(evenement) {
    if (evenement.target === dialogue.current) fermer();
  }

  return (
    <Dialogue
      ref={dialogue}
      $enFermeture={enFermeture}
      $largeur={largeur}
      onCancel={surEchap}
      onClick={surClic}
      aria-labelledby={idTitre}
    >
      <Cadre>
        <EnTete $teinte={teinte}>
          <Titre id={idTitre}>{titre}</Titre>
          <BoutonFermer type="button" onClick={fermer} aria-label="Fermer">
            ×
          </BoutonFermer>
        </EnTete>
        <Corps>{typeof children === 'function' ? children(fermer) : children}</Corps>
      </Cadre>
    </Dialogue>
  );
}

export default FenetreModale;
