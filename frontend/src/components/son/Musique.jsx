// Responsabilité : joue une musique en boucle, ou la met en pause (rien d'affiché).

import { useEffect, useRef } from 'react';

// reçoit source, joue pis volume de 0 à 100
function Musique({ source, joue, volume }) {
  const lecteur = useRef(null); // le lecteur audio, créé une seule fois

  // on crée le lecteur au premier affichage, pis on l'arrête si le composant disparaît
  useEffect(() => {
    const audio = new Audio(source);
    audio.preload = 'none'; // téléchargée juste quand elle joue
    audio.loop = true;
    lecteur.current = audio;
    return () => audio.pause();
  }, [source]);

  // le volume du lecteur va de 0 à 1, celui du curseur de 0 à 100
  useEffect(() => {
    lecteur.current.volume = volume / 100;
  }, [volume]);

  // quand joue change, on start ou on met en pause
  useEffect(() => {
    const audio = lecteur.current;

    if (!joue) {
      audio.pause();
      return undefined;
    }

    // start la musique, si le navigateur bloque parce qu'il y a pas encore eu de clic on réessaie
    function jouer() {
      audio.play().catch(() => {});
    }

    jouer();
    // le premier clic ou la première touche débloque le son
    document.addEventListener('pointerdown', jouer, { once: true });
    document.addEventListener('keydown', jouer, { once: true });

    return () => {
      document.removeEventListener('pointerdown', jouer);
      document.removeEventListener('keydown', jouer);
    };
  }, [joue]);

  return null;
}

export default Musique;
