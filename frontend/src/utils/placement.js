// Responsabilité : les calculs de position des cartes du carrousel.
// Inspiration : l'exemple « Coverflow » de Motion (motion.dev), https://images.motion.dev/examples/stage/react/gallery-odd-lights-coverflow/v-07b8c907e0fa/stage.mp4 (refait en CSS, sans la librairie).

// la disposition des cartes, en % de la largeur d'une carte
const ECART_CENTRE = 62; // distance entre la carte du centre et ses voisines
const ECART_COTE = 20; // distance entre deux cartes empilées sur un côté
const ROTATION = 55; // angle des cartes de côté, en degrés
const RECUL = 9.4; // profondeur des cartes de côté, en rem

// le reste d'une division, toujours positif
export function modulo(nombre, total) {
  return ((nombre % total) + total) % total;
}

// la distance entre une carte pis le centre, par le chemin le plus court sur la boucle
export function ecartCirculaire(ecart, total) {
  return modulo(ecart + total / 2, total) - total / 2;
}

// le transform d'une carte selon son écart avec le centre
export function placement(ecart) {
  const distance = Math.abs(ecart);
  const sens = ecart < 0 ? -1 : 1;

  let x;
  let profondeur;
  let angle;

  if (distance <= 1) {
    // entre le centre pis la première place de côté, on avance petit à petit
    x = ecart * ECART_CENTRE;
    profondeur = -RECUL * distance;
    angle = -ecart * ROTATION;
  } else {
    // plus loin, toutes les cartes ont le même angle pis s'empilent
    x = sens * (ECART_CENTRE + (distance - 1) * ECART_COTE);
    profondeur = -RECUL - (distance - 1) * 0.6;
    angle = -sens * ROTATION;
  }

  return `translateX(${x}%) translateZ(${profondeur}rem) rotateY(${angle}deg)`;
}
