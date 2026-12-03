// Chiffres de la partie (pas ceux d'une course : ça, c'est le moteur).

export const NOMBRE_COURSES = 3;

export const IDS_PERSONNAGES = Object.freeze([
  'banana', 'lievre', 'centaure', 'flipflop', 'hypnotiste',
  'partyanimal', 'magicien', 'scientifique', 'bouche', 'duelliste',
]);

// 2 personnages de plus que de pions.
export const PERSONNAGES_EN_SURPLUS = 2;

export const PLACES_POSSIBLES = Object.freeze([2, 3, 4]);

export const pionsParJoueur = (nombreJoueurs) => (nombreJoueurs === 2 ? 2 : 1);
