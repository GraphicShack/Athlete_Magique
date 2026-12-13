// Les messages du serveur sont enregistrés séparément des demandes du joueur.
export class FauxSocket {
  #ecouteurs = new Map();
  messages = [];
  data = {};

  constructor(auth = {}) {
    this.handshake = { auth };
  }

  on(nom, traiter) {
    this.#ecouteurs.set(nom, traiter);
  }

  recevoir(nom, ...argumentsRecus) {
    const traiter = this.#ecouteurs.get(nom);
    if (!traiter) throw new Error('Message sans écouteur : ' + nom);
    return traiter(...argumentsRecus);
  }

  emit(nom, donnees) {
    this.messages.push([nom, donnees]);
  }
}
