// Responsabilité : l'en-tête commun des pages (logo + un lien ou des actions à droite).

import imageLogo from '@/assets/images/logo.webp';
import { Bandeau, Marque, Droite, Logo, Lien } from './EnTetePage.styles.js';

// le logo à gauche pis le lien ou les actions à droite
// reçoit lien, actions, logo pis children. logo false = pas de logo
function EnTetePage({ lien, actions, logo = true, children }) {
  return (
    <Bandeau>
      <Marque>
        {logo && <Logo src={imageLogo} alt="Athlète Magique" />}
        {children}
      </Marque>
      <Droite>
        {actions}
        {lien && (
          <Lien to={lien.to} viewTransition>
            {lien.libelle}
          </Lien>
        )}
      </Droite>
    </Bandeau>
  );
}

export default EnTetePage;
