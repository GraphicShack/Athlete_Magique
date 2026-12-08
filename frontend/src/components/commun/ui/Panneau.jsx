// Responsabilité : la carte encadrée style livret (bandeau de titre coloré + cadre rétro).

import { Cadre, Bandeau, Titre, Aside, Contenu } from './Panneau.styles.js';

// la carte avec son bandeau pis son contenu
// reçoit titre, aside, entete, teinte, enEvidence pis children. entete = un bandeau perso au lieu du titre
function Panneau({ titre, aside, entete, teinte, enEvidence = false, children, ...props }) {
  return (
    <Cadre $teinte={teinte} $enEvidence={enEvidence} {...props}>
      {(titre || entete) && (
        <Bandeau $teinte={teinte}>
          {entete ?? <Titre>{titre}</Titre>}
          {aside && <Aside>{aside}</Aside>}
        </Bandeau>
      )}
      <Contenu>{children}</Contenu>
    </Cadre>
  );
}

export default Panneau;
