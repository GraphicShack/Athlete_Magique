/** Contrat de base : un personnage ne remplace que les comportements qu'il possède. */
export class Pouvoir {
  constructor(id, etape = null) {
    this.id = id;
    this.etape = etape;
  }

  actionsDebut() { return null; }
  actionsLancer() { return null; }
  bonusDeplacement() { return 0; }
  sauteTour() { return false; }
  attendChoixDuDe() { return false; }
  mouvementAvecBonus() { return true; }
  apresDeplacement(partie) { return partie; }
  apresArret(partie) { return partie; }
  duelsPossibles() { return []; }
}
