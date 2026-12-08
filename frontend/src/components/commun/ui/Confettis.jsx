// Responsabilité : une petite explosion de confettis (ex. quand on choisit un perso).

import { useState } from 'react';
import { useTheme } from 'styled-components';
import { trajectoireConfetti } from '@/styles/animations/confettis.js';
import { Zone, Morceau } from './Confettis.styles.js';

// relance une explosion chaque fois que declencheur change
// reçoit declencheur pis nombre, 24 par défaut
function Confettis({ declencheur, nombre = 24 }) {
  if (declencheur === null || declencheur === undefined || declencheur === false) return null;

  // key = nouveau déclencheur -> React recrée l'explosion pis l'anim repart
  return <Explosion key={String(declencheur)} nombre={nombre} />;
}

// une explosion, les confettis restent jusqu'à ce qu'ils soient tous tombés
function Explosion({ nombre }) {
  const { arcEnCiel } = useTheme();
  const [enVol, setEnVol] = useState(nombre); // morceaux pas encore retombés

  // tous tombés -> on enlève l'explosion de la page
  if (enVol === 0) return null;

  return (
    // onAnimationEnd est appelé chaque fois qu'un confetti finit son anim
    <Zone aria-hidden="true" onAnimationEnd={() => setEnVol((reste) => reste - 1)}>
      {Array.from({ length: nombre }, (_, rang) => (
        <Morceau
          key={rang}
          $rond={rang % 3 === 0} // un morceau sur trois est rond, les autres rectangulaires
          style={{ background: arcEnCiel[rang % arcEnCiel.length], ...trajectoireConfetti(rang, nombre) }}
        />
      ))}
    </Zone>
  );
}

export default Confettis;
