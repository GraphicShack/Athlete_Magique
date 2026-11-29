// Faire quelque chose plus tard (remplacée par une fausse horloge dans les tests).

export class Horloge {
  // Renvoie une fonction qui annule.
  plusTard(delai, action) {
    const minuteur = setTimeout(action, delai);
    return () => clearTimeout(minuteur);
  }
}
