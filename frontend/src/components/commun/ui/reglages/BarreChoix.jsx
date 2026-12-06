// Responsabilité : des boutons radio affichés comme une barre (ex. 2 · 3 · 4).

import { useId } from 'react';
import { Segments, Segment } from './BarreChoix.styles.js';

// un bouton radio par option, onChange reçoit l'option cochée
// reçoit options, valeur, onChange, inactifs, libelle pis aria-label. libelle = une fonction qui donne le texte d'un choix
function BarreChoix({ options, valeur, onChange, inactifs = [], libelle = (option) => option, ...props }) {
  // les boutons radio d'un même groupe doivent avoir le même nom unique
  const nom = useId();

  return (
    <Segments role="radiogroup" {...props}>
      {options.map((option) => (
        <Segment key={option}>
          <input
            type="radio"
            name={nom}
            value={option}
            checked={option === valeur}
            disabled={inactifs.includes(option)}
            onChange={() => onChange(option)}
          />
          <span>{libelle(option)}</span>
        </Segment>
      ))}
    </Segments>
  );
}

export default BarreChoix;
