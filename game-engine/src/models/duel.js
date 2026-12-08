/** Un duel garde son résultat jusqu'à ce que le serveur termine son affichage. */
export class Duel {
  constructor(donnees) { this.donnees = donnees; }

  static ouvrir(numero, idDuelliste, idCible) {
    return new Duel({ id: `d${numero}`, idDuelliste, idCible, valeurs: null, gagnant: null });
  }

  avec(changements) { return new Duel({ ...this.donnees, ...changements }); }
  toJSON() { return this.donnees; }
}
