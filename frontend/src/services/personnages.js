// Responsabilité : donne les persos avec leur image (seul accès aux données des persos).

import PERSONNAGES from '@/data/personnages/personnages.js';
import IMAGES_PERSONNAGES from '@/data/personnages/imagesPersonnages.js';

// la liste des persos, chacun avec son image. Les composants ont pas besoin d'aller chercher l'image eux-mêmes
const PERSONNAGES_AVEC_IMAGE = PERSONNAGES.map((personnage) => ({
  ...personnage,
  image: IMAGES_PERSONNAGES[personnage.id],
}));

// send back la liste des persos avec leur image
export function obtenirPersonnages() {
  return PERSONNAGES_AVEC_IMAGE;
}

// send back le perso qui a cet id
export function obtenirPersonnage(id) {
  return PERSONNAGES_AVEC_IMAGE.find((personnage) => personnage.id === id);
}
