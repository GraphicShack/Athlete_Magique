// Responsabilité : le bouton de l'app (rouge ou blanc), qui peut aussi être un lien vers une page.

import { Link } from 'react-router-dom';
import { Base } from './Bouton.styles.js';

// un bouton, ou un lien qui a l'air d'un bouton si on lui donne to
// reçoit variante, to pis children, le reste va au <button>. variante = principal rouge ou secondaire blanc
function Bouton({ variante = 'principal', type = 'button', to, children, ...props }) {
  // avec une adresse -> un <Link> qui a l'air d'un bouton, sinon un vrai <button>
  const lien = to ? { as: Link, to, viewTransition: true } : { type };
  return (
    <Base $variante={variante} {...lien} {...props}>
      {children}
    </Base>
  );
}

export default Bouton;
