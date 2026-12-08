// Responsabilité : le pion d'un joueur sur la piste (couché s'il est tombé, contour rouge si c'est son tour).

import { Disque, Image } from './Jeton.styles.js';

// le pion. saut = il saute depuis la case d'avant, fondu = il disparaît ou réapparaît
// reçoit couleur, initiales, image, tombe, actif, saut pis fondu
function Jeton({ couleur, initiales, image, tombe = false, actif = false, saut = null, fondu = null }) {
  return (
    // title = le texte qu'on voit quand on laisse la souris sur le pion
    <Disque
      $couleur={couleur}
      $avecImage={Boolean(image)}
      $tombe={tombe}
      $actif={actif}
      $saute={saut !== null}
      $fondu={fondu}
      // saut = d'où vient le pion en cases, pour l'anim
      style={saut ? { '--dx': saut.dx, '--dy': saut.dy } : undefined}
      title={tombe ? `${initiales} (tombé)` : initiales}
    >
      {image ? <Image src={image} alt="" /> : initiales}
    </Disque>
  );
}

export default Jeton;
