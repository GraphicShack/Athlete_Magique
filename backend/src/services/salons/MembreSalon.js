// Un joueur (ou un bot) dans un salon.

export class MembreSalon {
  constructor({ id, nom, bot = false, hote = false }) {
    this.id = id;
    this.nom = nom;
    this.bot = bot;
    this.hote = hote;
    this.connecte = true; // un bot est toujours « connecté »
    this.pret = true;
    this.aAbandonne = false; // parti pour de bon : un bot le remplace, il ne peut pas revenir
  }

  get deconnecte() {
    return !this.bot && !this.connecte;
  }

  // Bot, ou humain déconnecté.
  get estAuto() {
    return this.bot || !this.connecte;
  }
}
