// Un pion sur la piste ; à 2 joueurs, chacun en a 2.

import { pionsParJoueur } from '../regles/reglesPartie.js';

export class Pion {
  constructor({ id, idMembre, nom, numero }) {
    this.id = id;
    this.idMembre = idMembre; // le joueur du salon qui le contrôle
    this.nom = nom;
    this.numero = numero; // sa couleur à l'écran (1 à 4)
    Object.freeze(this);
  }
}

// Ex. à 2 : Félix (1), Angie (1), Félix (2), Angie (2).
export function creerPions(membres) {
  const parMembre = pionsParJoueur(membres.length);
  const pions = [];
  for (let rang = 0; rang < parMembre; rang += 1) {
    membres.forEach((membre, place) => {
      const seul = parMembre === 1;
      pions.push(
        new Pion({
          id: seul ? membre.id : `${membre.id}-${rang + 1}`,
          idMembre: membre.id,
          nom: seul ? membre.nom : `${membre.nom} (${rang + 1})`,
          numero: rang * membres.length + place + 1,
        })
      );
    });
  }
  return pions;
}
