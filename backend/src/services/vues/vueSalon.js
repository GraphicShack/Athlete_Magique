// Le message salon:etat pour un joueur.

export function vueSalon(salon, idMoi) {
  return {
    code: salon.code,
    placesMax: salon.placesMax,
    idMoi,
    idHote: salon.idHote,
    vitesseBots: salon.vitesseBots,
    statut: salon.statut,
    joueurs: salon.membres.map(({ id, nom, hote, bot, pret, connecte }) => ({ id, nom, hote, bot, pret, connecte })),
  };
}
