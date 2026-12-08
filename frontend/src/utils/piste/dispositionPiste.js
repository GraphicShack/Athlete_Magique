// Responsabilité : la géométrie de la piste (colonne, rangée, couleur de chaque case).

// la taille de la grille du plateau
export const COLONNES = 8;
export const RANGEES = 4;

// le rang de chaque place, 0 pour le Départ, 1 à 30 pour les cases pis 31 pour l'Arrivée
export const RANG_DEPART = 0;
export const RANG_ARRIVEE = COLONNES * RANGEES - 1;

// la colonne pis la rangée d'une place selon son rang, ça commence à 1
export function positionSurPiste(rang) {
  const rangee = Math.floor(rang / COLONNES) + 1;
  const place = rang % COLONNES; // 0 à 7, dans le sens de lecture de la rangée
  // rangées 1 pis 3 de gauche à droite, rangées 2 pis 4 de droite à gauche
  const colonne = rangee % 2 === 1 ? place + 1 : COLONNES - place;
  return { colonne, rangee };
}

// la colonne pis la rangée d'une case de 1 à 30
export function positionCase(numero) {
  return positionSurPiste(numero);
}

// une case sur cinq est un repère qui affiche son numéro
export function estRepere(numero) {
  return numero % 5 === 0;
}

// la couleur d'une case, 0 à 3 pour rose, or, vert pis bleu. 4 tombe sur un repère
export function indiceCouleur(numero) {
  return (numero - 1) % 5;
}

// le saut d'une place à la suivante, de combien de colonnes pis de rangées est la place d'avant
export function sautEntre(depuis, vers) {
  const a = positionSurPiste(Math.min(depuis, RANG_ARRIVEE));
  const b = positionSurPiste(Math.min(vers, RANG_ARRIVEE));
  return { dx: a.colonne - b.colonne, dy: a.rangee - b.rangee };
}
