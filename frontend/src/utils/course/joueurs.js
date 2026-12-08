// Responsabilité : distinguer un pion du joueur auquel il appartient.

export const trouverPion = (partie, id) => partie.joueurs.find((pion) => pion.id === id);
export const proprietaire = (partie, idPion) => trouverPion(partie, idPion)?.idJoueur;
export const estMonTour = (partie) => proprietaire(partie, partie.idActif) === partie.idMoi;
