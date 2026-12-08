/** Propriétaire de pions : son pointage est commun à tous ses personnages. */
export class Joueur {
  constructor(pions) {
    this.pions = pions;
  }

  get id() { return this.pions[0].idJoueur; }

  resumer() {
    const p = this.pions[0];
    const personnages = this.pions.map((pion) => pion.idPersonnage);
    const places = this.pions.filter((pion) => pion.place !== null).map((pion) => pion.place);
    return {
      id: this.id, numero: p.numero, nom: p.nom, bot: p.bot,
      points: p.points, victoires: p.victoires, total: p.points,
      pointsCourse: this.pions.reduce((somme, pion) => somme + pion.pointsCourse, 0),
      etoiles: this.pions.reduce((somme, pion) => somme + pion.etoiles, 0),
      place: places.length ? Math.min(...places) : null,
      personnages, places,
      idPersonnage: personnages.length === 1 ? personnages[0] : null,
    };
  }
}
