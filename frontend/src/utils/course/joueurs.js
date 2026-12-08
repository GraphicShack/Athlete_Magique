// Responsabilité : distinguer un pion du joueur auquel il appartient.

export const trouverPion = (partie, id) => partie.joueurs.find((pion) => pion.id === id);
export const proprietaire = (partie, idPion) => {
  const pion = trouverPion(partie, idPion);
  return pion?.idJoueur ?? pion?.id;
};
export const estMonPion = (pion, idMoi) => Boolean(pion && (pion.id === idMoi || pion.idJoueur === idMoi));
export const estMonTour = (partie) => estMonPion(trouverPion(partie, partie.idActif), partie.idMoi);
