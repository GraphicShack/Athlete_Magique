// Responsabilité : un petit bouton discret (ex. « Retirer », « Ajouter un bot »).

import { Base } from './PetitBouton.styles.js';

// un petit bouton
// reçoit children, le reste va au <button>
function PetitBouton({ children, ...props }) {
  return (
    <Base type="button" {...props}>
      {children}
    </Base>
  );
}

export default PetitBouton;
