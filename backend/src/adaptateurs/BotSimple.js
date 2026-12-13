// Bot simple (tests unitaires) : des choix faciles, sans tactique par personnage.

import { StrategieBot } from '../contrats/StrategieBot.js';
import { unAuHasard } from '../services/outils/hasard.js';

// Le pion le plus loin devant, et son avance en cases.
function leader({ joueurs, idActif }, cibles) {
  const position = (id) => joueurs.find((joueur) => joueur.id === id).position;
  const [premier] = [...cibles].sort((a, b) => position(b) - position(a));
  return { id: premier, avance: position(premier) - position(idActif) };
}

// Actions à réfléchir : est-ce que ça vaut la peine ?
const VAUT_LA_PEINE = {
  HYPNOTISER: (etat, { ciblesPossibles }) => leader(etat, ciblesPossibles).avance > 3,
  ECHANGER: (etat, { ciblesPossibles }) => leader(etat, ciblesPossibles).avance > 5,
  RELANCER: ({ tour }) => tour.de.valeur <= 3,
  DOUBLER: ({ tour }) => tour.de.valeur >= 4,
};

export class BotSimple extends StrategieBot {
  #tirer;

  constructor({ tirer = Math.random } = {}) {
    super();
    this.#tirer = tirer;
  }

  choisirPersonnage({ personnagesLibres }) {
    return unAuHasard(personnagesLibres, this.#tirer);
  }

  // Une action qui vaut la peine, sinon la plus ordinaire.
  choisirAction(etat) {
    const { actions } = etat.tour;
    const bonne = actions.find((action) => VAUT_LA_PEINE[action.type]?.(etat, action));
    const choisie = bonne ?? actions.find(({ type }) => !VAUT_LA_PEINE[type]) ?? actions[0];
    return { type: choisie.type, cible: choisie.ciblesPossibles && leader(etat, choisie.ciblesPossibles).id };
  }

  repondreDuel() {
    return true; // Un duel, ça se tente toujours.
  }
}
