// Responsabilité : un petit texte dans une pilule blanche.

import { Pilule } from './Etiquette.styles.js';

// le texte dans une pilule
// reçoit children, le texte
function Etiquette({ children }) {
  return <Pilule>{children}</Pilule>;
}

export default Etiquette;
