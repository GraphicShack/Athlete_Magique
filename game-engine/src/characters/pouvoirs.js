/** Ces correspondances décrivent les pouvoirs; les effets sont calculés dans rules/. */
export const ETAPE_DU_POUVOIR = Object.freeze({
  hypnotiste: 'debut', partyanimal: 'debut',
  magicien: 'lancer', scientifique: 'lancer', flipflop: 'lancer',
  lievre: 'deplacement', centaure: 'deplacement',
});

export function bonusDeplacement(partie, personnage) {
  if (personnage.idPersonnage === 'lievre') return 2;
  if (personnage.idPersonnage === 'partyanimal') {
    return partie.joueurs.filter((p) => p.id !== personnage.id &&
      p.etat !== 'elimine' && p.position <= 30 && p.position === personnage.position).length;
  }
  return 0;
}
